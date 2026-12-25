/** Owns the truck sprite, its physics hitbox, and token pickup/drop behavior. */
import Phaser from 'phaser'
import type { EquationToken } from '../equation'
import type { NumberScene } from '../NumberScene'
import { TRUCK_SCALE_FACTOR } from './constants'
import { getPanelScale } from './layout'

/** Keeps truck movement and carrying state out of the scene coordinator. */
export class TruckController {
  private readonly scene: NumberScene
  private readonly tokens: EquationToken[]
  private readonly equalsButton: Phaser.GameObjects.Rectangle
  // Preserve the held token's collision state while it is attached to the truck.
  private heldTokenValue: EquationToken | null = null
  private heldTokenCollisionMask: number | null = null
  private grabFlashTimer: Phaser.Time.TimerEvent | null = null
  // The invisible rectangle drives Matter movement; the image is offset to match its nose.
  private cursorBox: Phaser.GameObjects.Rectangle | null = null
  private truckSprite: Phaser.GameObjects.Image | null = null
  private cursorHalfLength = 0
  private cursorGripOffset = 0
  private truckImageSize = 0
  private truckScale: number
  private readonly initialTruckScale: number

  /** Creates truck visuals and binds input/cleanup to the owning scene lifecycle. */
  constructor(
    scene: NumberScene,
    tokens: EquationToken[],
    equalsButton: Phaser.GameObjects.Rectangle,
  ) {
    this.scene = scene
    this.tokens = tokens
    this.equalsButton = equalsButton
    // Keep initial scale as the reference for future resize ratios.
    this.truckScale = getPanelScale(scene.scale.width, scene.scale.height) * TRUCK_SCALE_FACTOR
    this.initialTruckScale = this.truckScale
    this.createTruck()
    scene.input.on('pointerdown', this.handlePointerDown)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  /** Exposes the carried token so other scene systems can avoid updating it. */
  get heldToken(): EquationToken | null {
    return this.heldTokenValue
  }

  /** Rescales the truck and hitbox when the game viewport changes. */
  resize(width: number, height: number) {
    const nextTruckScale = getPanelScale(width, height) * TRUCK_SCALE_FACTOR
    // Scale from the creation size, not the previous resize, to avoid cumulative drift.
    const truckScaleFactor = nextTruckScale / this.initialTruckScale

    this.truckScale = nextTruckScale
    this.truckImageSize = 184 * nextTruckScale
    this.cursorHalfLength = this.truckImageSize * 25 / 32 / 2
    this.cursorGripOffset = this.cursorHalfLength
    this.cursorBox?.setScale(truckScaleFactor)
    this.truckSprite?.setDisplaySize(this.truckImageSize, this.truckImageSize)
  }

  /** Moves the truck toward the pointer and keeps any carried token at its grip. */
  update() {
    if (!this.cursorBox || !this.truckSprite) return

    const pointer = this.scene.input.activePointer
    const deltaX = pointer.worldX - this.cursorBox.x
    const deltaY = pointer.worldY - this.cursorBox.y
    const targetAngle = deltaX * deltaX + deltaY * deltaY > 1
      ? Phaser.Math.Angle.Between(this.cursorBox.x, this.cursorBox.y, pointer.worldX, pointer.worldY)
      : this.cursorBox.rotation
    // The truck stops once its nose reaches the pointer instead of moving its center over it.
    const distanceToPointer = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
    // The capped proportional speed keeps pointer-driven motion smooth and controllable.
    const maxSpeed = 2.4
    const speed = Phaser.Math.Clamp(
      (distanceToPointer - this.cursorHalfLength) * 0.12,
      0,
      maxSpeed,
    )

    // Drive only along the facing direction so pointer wiggles don't push the box sideways.
    this.scene.matter.setVelocity(
      this.cursorBox,
      Math.cos(targetAngle) * speed,
      Math.sin(targetAngle) * speed,
    )
    this.cursorBox.setRotation(targetAngle)
    this.scene.matter.setAngularVelocity(this.cursorBox, 0)

    if (this.heldTokenValue) {
      // Attach the held token to the grip point in the truck's rotated coordinate system.
      const gripX = this.cursorBox.x + Math.cos(this.cursorBox.rotation) * this.cursorGripOffset
      const gripY = this.cursorBox.y + Math.sin(this.cursorBox.rotation) * this.cursorGripOffset
      this.scene.matter.body.setPosition(this.heldTokenValue.body, { x: gripX, y: gripY })
      this.scene.matter.body.setAngle(this.heldTokenValue.body, this.cursorBox.rotation)
    }

    const imageCenterOffset = 1.5 * this.truckImageSize / 32
    const imageYCenterOffset = -0.5 * this.truckImageSize / 32
    // Rotate the sprite's local art offset into world space around the physics hitbox.
    this.truckSprite
      .setPosition(
        this.cursorBox.x + Math.cos(targetAngle) * imageCenterOffset -
          Math.sin(targetAngle) * imageYCenterOffset,
        this.cursorBox.y + Math.sin(targetAngle) * imageCenterOffset +
          Math.cos(targetAngle) * imageYCenterOffset,
      )
      .setRotation(targetAngle)
  }

  /** Creates the invisible physics hitbox and crisp idle/grabbing sprites. */
  private createTruck() {
    const pointer = this.scene.input.activePointer
    this.truckImageSize = 184 * this.truckScale
    // Match the hitbox to the truck artwork while leaving the grip just beyond its nose.
    const cursorWidth = this.truckImageSize * 25 / 32
    const cursorHeight = this.truckImageSize * 13 / 32
    this.cursorHalfLength = cursorWidth / 2
    this.cursorGripOffset = this.cursorHalfLength
    const cursorBox = this.scene.add
      .rectangle(pointer.worldX, pointer.worldY, cursorWidth, cursorHeight, 0xffffff, 0)
      .setDepth(1)
    this.cursorBox = cursorBox
    this.scene.matter.add.gameObject(cursorBox, {
      density: 0.005,
      friction: 0.1,
      frictionAir: 0.08,
      shape: { type: 'rectangle', width: cursorWidth, height: cursorHeight },
    })

    this.scene.textures.get('truck-idle').setFilter(Phaser.Textures.FilterMode.NEAREST)
    this.scene.textures.get('truck-grabbing').setFilter(Phaser.Textures.FilterMode.NEAREST)
    this.truckSprite = this.scene.add
      .image(pointer.worldX, pointer.worldY, 'truck-idle')
      .setDisplaySize(this.truckImageSize, this.truckImageSize)
      .setDepth(2)
  }

  /** Drops a carried token or picks the closest token directly in front of the truck. */
  private handlePointerDown = (clickedPointer: Phaser.Input.Pointer) => {
    const cursorBox = this.cursorBox
    // Reserve the equals button for evaluation and ignore non-left clicks.
    if (
      clickedPointer.button !== 0 ||
      this.equalsButton.getBounds().contains(clickedPointer.worldX, clickedPointer.worldY) ||
      !cursorBox
    ) {
      return
    }

    if (this.heldTokenValue) {
      const heldToken = this.heldTokenValue
      heldToken.object.setDepth(0)
      this.grabFlashTimer?.remove(false)
      this.grabFlashTimer = null
      this.truckSprite?.setTexture('truck-idle')
      // Restore normal physics and collisions before returning the token to the field.
      this.scene.matter.body.set(heldToken.body, 'isSensor', false)
      this.scene.matter.body.setStatic(heldToken.body, false)
      if (this.heldTokenCollisionMask !== null) {
        heldToken.body.collisionFilter.mask = this.heldTokenCollisionMask
      }
      this.scene.matter.body.setVelocity(heldToken.body, { x: 0, y: 0 })
      this.heldTokenValue = null
      this.heldTokenCollisionMask = null
      return
    }

    const forwardX = Math.cos(cursorBox.rotation)
    const forwardY = Math.sin(cursorBox.rotation)
    // Measure reach from the truck's nose, not its center, to match the grabbing artwork.
    const gripX = cursorBox.x + forwardX * this.cursorGripOffset
    const gripY = cursorBox.y + forwardY * this.cursorGripOffset
    const closestToken = this.tokens
      .map((token) => {
        const offsetX = token.object.x - cursorBox.x
        const offsetY = token.object.y - cursorBox.y
        // Project onto the facing vector so tokens behind the truck are ineligible.
        const forwardDistance = offsetX * forwardX + offsetY * forwardY
        const tokenRadius = Math.hypot(
          (token.body.bounds.max.x - token.body.bounds.min.x) / 2,
          (token.body.bounds.max.y - token.body.bounds.min.y) / 2,
        )
        return {
          token,
          distance: Phaser.Math.Distance.Between(gripX, gripY, token.object.x, token.object.y),
          pickupDistance: tokenRadius + 12 * this.truckScale,
          isInFront: forwardDistance >= this.cursorHalfLength - 12 * this.truckScale,
        }
      })
      .filter(({ distance, pickupDistance, isInFront }) =>
        isInFront && distance <= pickupDistance,
      )
      .sort((first, second) => first.distance - second.distance)[0]?.token

    if (!closestToken) {
      this.truckSprite?.setTexture('truck-grabbing')
      this.grabFlashTimer?.remove(false)
      // Give an empty click a brief grab animation without leaving the truck in that state.
      this.grabFlashTimer = this.scene.time.delayedCall(100, () => {
        this.grabFlashTimer = null
        if (!this.heldTokenValue) this.truckSprite?.setTexture('truck-idle')
      })
      return
    }

    this.grabFlashTimer?.remove(false)
    this.grabFlashTimer = null
    this.heldTokenValue = closestToken
    closestToken.rotationToUpright = null
    closestToken.object.setDepth(3)
    this.truckSprite?.setTexture('truck-grabbing')
    // Disable collisions while carried and remember the prior mask for the later drop.
    this.heldTokenCollisionMask = closestToken.body.collisionFilter.mask
    closestToken.body.collisionFilter.mask = 0
    this.scene.matter.body.set(closestToken.body, 'isSensor', true)
    this.scene.matter.body.setStatic(closestToken.body, true)
    this.scene.matter.body.setVelocity(closestToken.body, { x: 0, y: 0 })
    this.scene.matter.body.setAngularVelocity(closestToken.body, 0)
  }

  /** Removes the input listener and any pending empty-grab animation on scene shutdown. */
  private destroy = () => {
    this.scene.input.off('pointerdown', this.handlePointerDown)
    this.grabFlashTimer?.remove(false)
    this.grabFlashTimer = null
  }
}
