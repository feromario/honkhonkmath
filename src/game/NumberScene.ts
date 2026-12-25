import Phaser from 'phaser'
import constructionPanelsImage from '../assets/construction-panels.png'
import gameBackgroundImage from '../assets/game-background.png'
import truckGrabbingImage from '../assets/truck-grabbing.png'
import truckIdleImage from '../assets/truck-idle.png'
import { evaluateEquation, type EquationToken } from './equation'

export const DEBUG_MODE = false

const PANEL_ART_SCALE = 1.3
const TRUCK_SCALE_FACTOR = 0.7
const TOKEN_SCALE_FACTOR = 0.8
const PANEL_WIDTH = 920
const PANEL_HEIGHT = 220

const getPanelScale = (width: number, height: number) =>
  Math.min(
    1,
    (width - 32) / (PANEL_WIDTH * PANEL_ART_SCALE),
    (height - 32) / (PANEL_HEIGHT * PANEL_ART_SCALE),
  )

// creates scene for objects and behaviours
export class NumberScene extends Phaser.Scene {
  private tokens: EquationToken[] = []
  private heldToken: EquationToken | null = null
  private heldTokenCollisionMask: number | null = null
  private grabFlashTimer: Phaser.Time.TimerEvent | null = null
  private cursorBox: Phaser.GameObjects.Rectangle | null = null
  private truckSprite: Phaser.GameObjects.Image | null = null
  private cursorHalfLength = 0
  private cursorGripOffset = 0
  private truckImageSize = 0
  private truckScale = 1

  constructor() {
    super('NumberScene') // internal name for the scene
  }

  preload() {
    this.load.image('game-background', gameBackgroundImage)
    this.load.image('construction-panels', constructionPanelsImage)
    this.load.image('truck-idle', truckIdleImage)
    this.load.image('truck-grabbing', truckGrabbingImage)
  }

  create() { // runs when scene starts
    // With no gravity, each token stays at rest until a collision moves it.
    this.matter.world.setBounds(0, 0, this.scale.width, this.scale.height)

    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2
    const background = this.add.image(centerX, centerY, 'game-background').setDepth(-1)
    const backgroundWidth = background.width
    const backgroundHeight = background.height
    const fitBackground = (width: number, height: number) => {
      background
        .setPosition(width / 2, height / 2)
        .setScale(Math.max(width / backgroundWidth, height / backgroundHeight))
    }
    fitBackground(this.scale.width, this.scale.height)

    const panel = this.add.container(centerX, centerY)
      .setScale(getPanelScale(this.scale.width, this.scale.height))

    const panelArt = this.add.image(0, 0, 'construction-panels')
    panelArt.setDisplaySize(
      PANEL_WIDTH * PANEL_ART_SCALE,
      PANEL_WIDTH * PANEL_ART_SCALE * panelArt.height / panelArt.width,
    )
    panel.add(panelArt)

    const constructionLabel = this.add.text(-215 * PANEL_ART_SCALE, -84 * PANEL_ART_SCALE, 'CONSTRUCTION ZONE', {
      fontFamily: 'Ranchers',
      fontSize: `${16 * PANEL_ART_SCALE}px`,
      color: '#374151',
    }).setOrigin(0.5)
    panel.add(constructionLabel)

    const equalsButton = this.add.rectangle(
      131 * PANEL_ART_SCALE,
      0,
      140 * PANEL_ART_SCALE,
      138 * PANEL_ART_SCALE,
      0xffffff,
      0,
    )
      .setInteractive({ useHandCursor: true })
    panel.add(equalsButton)

    const resultLabel = this.add.text(350 * PANEL_ART_SCALE, -84 * PANEL_ART_SCALE, 'RESULT', {
      fontFamily: 'Ranchers',
      fontSize: `${16 * PANEL_ART_SCALE}px`,
      color: '#374151',
    }).setOrigin(0.5)
    panel.add(resultLabel)

    const resultText = this.add.text(350 * PANEL_ART_SCALE, 0, '?', {
      fontFamily: 'Ranchers',
      fontSize: `${42 * PANEL_ART_SCALE}px`,
      color: '#131110',
    }).setOrigin(0.5)
    panel.add(resultText)

    equalsButton.on('pointerdown', () => {
      const currentPanelScale = getPanelScale(this.scale.width, this.scale.height)
      const panelContentScale = PANEL_ART_SCALE * currentPanelScale
      const zoneLeft = this.scale.width / 2 - 448 * panelContentScale
      const zoneRight = this.scale.width / 2 + 20 * panelContentScale
      const zoneTop = this.scale.height / 2 - 58 * panelContentScale
      const zoneBottom = this.scale.height / 2 + 58 * panelContentScale
      const arrangedTokens = this.tokens
        .filter(({ object }) =>
          object.x >= zoneLeft &&
          object.x <= zoneRight &&
          object.y >= zoneTop &&
          object.y <= zoneBottom,
        )
        .sort((first, second) => first.object.x - second.object.x)

      const evaluation = evaluateEquation(arrangedTokens)
      if (evaluation.valid) {
        resultText
          .setFontSize(`${42 * PANEL_ART_SCALE}px`)
          .setColor('#131110')
          .setText(String(evaluation.value))
      } else {
        resultText
          .setFontSize(`${16 * PANEL_ART_SCALE}px`)
          .setColor('#b91c1c')
          .setText(evaluation.message)
      }
    })

    const panelScale = getPanelScale(this.scale.width, this.scale.height)
    const truckScale = panelScale * TRUCK_SCALE_FACTOR
    const tokenScale = truckScale * TOKEN_SCALE_FACTOR
    const initialTruckScale = truckScale
    const initialTokenScale = tokenScale
    this.truckScale = truckScale
    const panelWidth = PANEL_WIDTH * PANEL_ART_SCALE * panelScale
    const panelHeight = PANEL_HEIGHT * PANEL_ART_SCALE * panelScale
    const panelLeft = centerX - panelWidth / 2
    const panelRight = centerX + panelWidth / 2
    const panelTop = centerY - panelHeight / 2
    const panelBottom = centerY + panelHeight / 2
    const tokenTypes: Array<Pick<EquationToken, 'value' | 'kind'>> = [
      { value: '1', kind: 'number' },
      { value: '2', kind: 'number' },
      { value: '3', kind: 'number' },
      { value: '4', kind: 'number' },
      { value: '5', kind: 'number' },
      { value: '6', kind: 'number' },
      { value: '7', kind: 'number' },
      { value: '8', kind: 'number' },
      { value: '9', kind: 'number' },
      { value: '−', kind: 'operator' },
      { value: '+', kind: 'operator' },
      { value: '×', kind: 'operator' },
    ]
    const tokenDefinitions = tokenTypes.flatMap((token) => [token, { ...token }])

    const addToken = (value: string, kind: EquationToken['kind'], x: number, y: number) => {
      const object = this.add
        .text(x, y, value, {
          fontFamily: 'Ranchers',
          fontSize: `${Math.round(144 * tokenScale)}px`,
          color: '#131110',
        })
        .setOrigin(0.5)

      const width = kind === 'number'
        ? Math.max(30 * tokenScale, Math.min(66 * tokenScale, object.width * 0.8))
        : value === '−'
          ? 76 * tokenScale
          : 72 * tokenScale
      const height = kind === 'number'
        ? 112 * tokenScale
        : value === '−'
          ? 28 * tokenScale
          : 72 * tokenScale

      this.matter.add.gameObject(object, {
        isStatic: DEBUG_MODE,
        density: 0.02,
        restitution: 0.05,
        friction: 0.1,
        frictionAir: 0.04,
        shape: { type: 'rectangle', width, height },
      })
      const body = this.matter.getMatterBodies([object])[0]
      if (!body) throw new Error(`Could not create a physics body for token "${value}".`)

      object.setOrigin(0.5)
      this.tokens.push({ value, kind, object, body, rotationToUpright: null })
    }

    const sideAssignments = Phaser.Utils.Array.Shuffle([
      ...Array(10).fill(0),
      ...Array(2).fill(1),
      ...Array(10).fill(2),
      ...Array(2).fill(3),
    ])
    const sideCounts = [0, 0, 0, 0]
    sideAssignments.forEach((side) => {
      sideCounts[side] += 1
    })
    const sideSlots = [0, 0, 0, 0]
    const edgeMargin = 80 * tokenScale
    const randomGap = (availableSpace: number) =>
      Phaser.Math.Between(50, Math.max(50, Math.min(260, availableSpace)))

    tokenDefinitions.forEach((token, index) => {
      const side = sideAssignments[index]
      const slot = sideSlots[side]
      sideSlots[side] += 1
      const fraction = (slot + 1) / (sideCounts[side] + 1)
      let x: number
      let y: number

      if (side === 0) {
        x = panelLeft + panelWidth * fraction
        y = panelTop - randomGap(panelTop - edgeMargin)
      } else if (side === 1) {
        x = panelRight + randomGap(this.scale.width - panelRight - edgeMargin)
        y = Phaser.Math.Linear(edgeMargin, this.scale.height - edgeMargin, fraction)
      } else if (side === 2) {
        x = panelRight - panelWidth * fraction
        y = panelBottom + randomGap(this.scale.height - panelBottom - edgeMargin)
      } else {
        x = panelLeft - randomGap(panelLeft - edgeMargin)
        y = Phaser.Math.Linear(edgeMargin, this.scale.height - edgeMargin, fraction)
      }

      x = Phaser.Math.Clamp(x, edgeMargin, this.scale.width - edgeMargin)
      y = Phaser.Math.Clamp(y, edgeMargin, this.scale.height - edgeMargin)
      addToken(token.value, token.kind, x, y)
    })

    // The truck faces right in its source image, with its nose toward the pointer.
    const pointer = this.input.activePointer
    this.truckImageSize = 184 * truckScale
    const cursorWidth = this.truckImageSize * 25 / 32
    const cursorHeight = this.truckImageSize * 13 / 32
    this.cursorHalfLength = cursorWidth / 2
    this.cursorGripOffset = this.cursorHalfLength
    const cursorBox = this.add
      .rectangle(
        pointer.worldX,
        pointer.worldY,
        cursorWidth,
        cursorHeight,
        0xffffff,
        0,
      )
      .setDepth(1)
    this.cursorBox = cursorBox
    this.matter.add.gameObject(cursorBox, {
      density: 0.005,
      friction: 0.1,
      frictionAir: 0.08,
      shape: { type: 'rectangle', width: cursorWidth, height: cursorHeight },
    })

    this.textures.get('truck-idle').setFilter(Phaser.Textures.FilterMode.NEAREST)
    this.textures.get('truck-grabbing').setFilter(Phaser.Textures.FilterMode.NEAREST)
    this.truckSprite = this.add
      .image(pointer.worldX, pointer.worldY, 'truck-idle')
      .setDisplaySize(this.truckImageSize, this.truckImageSize)
      .setDepth(2)

    // Pick up only from the truck's front; click again to drop the carried piece.
    this.input.on('pointerdown', (clickedPointer: Phaser.Input.Pointer) => {
      const cursorBox = this.cursorBox
      if (
        clickedPointer.button !== 0 ||
        equalsButton.getBounds().contains(clickedPointer.worldX, clickedPointer.worldY) ||
        !cursorBox
      ) {
        return
      }

      if (this.heldToken) {
        const heldToken = this.heldToken
        heldToken.object.setDepth(0)
        this.grabFlashTimer?.remove(false)
        this.grabFlashTimer = null
        this.truckSprite?.setTexture('truck-idle')
        this.matter.body.set(heldToken.body, 'isSensor', false)
        this.matter.body.setStatic(heldToken.body, false)
        if (this.heldTokenCollisionMask !== null) {
          heldToken.body.collisionFilter.mask = this.heldTokenCollisionMask
        }
        this.matter.body.setVelocity(heldToken.body, { x: 0, y: 0 })
        this.heldToken = null
        this.heldTokenCollisionMask = null
        return
      }

      const forwardX = Math.cos(cursorBox.rotation)
      const forwardY = Math.sin(cursorBox.rotation)
      const gripX = cursorBox.x + forwardX * this.cursorGripOffset
      const gripY = cursorBox.y + forwardY * this.cursorGripOffset
      const closestToken = this.tokens
        .map((token) => {
          const offsetX = token.object.x - cursorBox.x
          const offsetY = token.object.y - cursorBox.y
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
        this.grabFlashTimer = this.time.delayedCall(100, () => {
          this.grabFlashTimer = null
          if (!this.heldToken) this.truckSprite?.setTexture('truck-idle')
        })
        return
      }

      this.grabFlashTimer?.remove(false)
      this.grabFlashTimer = null
      this.heldToken = closestToken
      closestToken.rotationToUpright = null
      closestToken.object.setDepth(3)
      this.truckSprite?.setTexture('truck-grabbing')
      this.heldTokenCollisionMask = closestToken.body.collisionFilter.mask
      closestToken.body.collisionFilter.mask = 0
      this.matter.body.set(closestToken.body, 'isSensor', true)
      this.matter.body.setStatic(closestToken.body, true)
      this.matter.body.setVelocity(closestToken.body, { x: 0, y: 0 })
      this.matter.body.setAngularVelocity(closestToken.body, 0)
    })

    this.scale.on(Phaser.Scale.Events.RESIZE, (gameSize: Phaser.Structs.Size) => {
      this.matter.world.setBounds(0, 0, gameSize.width, gameSize.height)
      fitBackground(gameSize.width, gameSize.height)

      const nextPanelScale = getPanelScale(gameSize.width, gameSize.height)
      const nextTruckScale = nextPanelScale * TRUCK_SCALE_FACTOR
      const nextTokenScale = nextTruckScale * TOKEN_SCALE_FACTOR
      const truckScaleFactor = nextTruckScale / initialTruckScale
      const tokenScaleFactor = nextTokenScale / initialTokenScale
      panel
        .setPosition(gameSize.width / 2, gameSize.height / 2)
        .setScale(nextPanelScale)

      for (const token of this.tokens) {
        token.object.setScale(tokenScaleFactor)
      }

      this.truckScale = nextTruckScale
      this.truckImageSize = 184 * nextTruckScale
      this.cursorHalfLength = this.truckImageSize * 25 / 32 / 2
      this.cursorGripOffset = this.cursorHalfLength
      this.cursorBox?.setScale(truckScaleFactor)
      this.truckSprite?.setDisplaySize(this.truckImageSize, this.truckImageSize)
    })
  }

  update() {
    const panelScale = getPanelScale(this.scale.width, this.scale.height)
    const panelContentScale = PANEL_ART_SCALE * panelScale
    const zoneLeft = this.scale.width / 2 - 448 * panelContentScale
    const zoneRight = this.scale.width / 2 + 20 * panelContentScale
    const zoneTop = this.scale.height / 2 - 58 * panelContentScale
    const zoneBottom = this.scale.height / 2 + 58 * panelContentScale
    const now = this.time.now

    for (const token of this.tokens) {
      if (token === this.heldToken) continue

      const insideZone =
        token.object.x >= zoneLeft &&
        token.object.x <= zoneRight &&
        token.object.y >= zoneTop &&
        token.object.y <= zoneBottom

      if (!insideZone) {
        token.rotationToUpright = null
        continue
      }

      if (token.rotationToUpright === null) {
        const startAngle = Phaser.Math.Angle.Wrap(token.object.rotation)
        const rotationDelta = Phaser.Math.Angle.Wrap(-startAngle)
        if (Math.abs(rotationDelta) < 0.01) {
          this.matter.setAngularVelocity(token.body, 0)
          continue
        }

        token.rotationToUpright = {
          startAngle,
          rotationDelta,
          startedAt: now,
          duration: Phaser.Math.Between(3000, 5000),
        }
      }

      const rotation = token.rotationToUpright
      const progress = Phaser.Math.Clamp((now - rotation.startedAt) / rotation.duration, 0, 1)
      const smoothProgress = progress * progress * (3 - 2 * progress)
      token.object.setRotation(rotation.startAngle + rotation.rotationDelta * smoothProgress)
      this.matter.setAngularVelocity(token.body, 0)

      if (progress >= 1) {
        token.object.setRotation(0)
        token.rotationToUpright = null
      }
    }

    if (!this.cursorBox || !this.truckSprite) return

    const pointer = this.input.activePointer
    const deltaX = pointer.worldX - this.cursorBox.x
    const deltaY = pointer.worldY - this.cursorBox.y
    const targetAngle = deltaX * deltaX + deltaY * deltaY > 1
      ? Phaser.Math.Angle.Between(this.cursorBox.x, this.cursorBox.y, pointer.worldX, pointer.worldY)
      : this.cursorBox.rotation
    const distanceToPointer = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
    const maxSpeed = 2.4
    const speed = Phaser.Math.Clamp(
      (distanceToPointer - this.cursorHalfLength) * 0.12,
      0,
      maxSpeed,
    )

    // Drive only along the facing direction so pointer wiggles don't push the box sideways.
    this.matter.setVelocity(
      this.cursorBox,
      Math.cos(targetAngle) * speed,
      Math.sin(targetAngle) * speed,
    )
    this.cursorBox.setRotation(targetAngle)
    this.matter.setAngularVelocity(this.cursorBox, 0)

    if (this.heldToken) {
      const gripX = this.cursorBox.x + Math.cos(this.cursorBox.rotation) * this.cursorGripOffset
      const gripY = this.cursorBox.y + Math.sin(this.cursorBox.rotation) * this.cursorGripOffset
      this.matter.body.setPosition(this.heldToken.body, { x: gripX, y: gripY })
      this.matter.body.setAngle(this.heldToken.body, this.cursorBox.rotation)
    }

    const imageCenterOffset = 1.5 * this.truckImageSize / 32
    const imageYCenterOffset = -0.5 * this.truckImageSize / 32
    this.truckSprite
      .setPosition(
        this.cursorBox.x + Math.cos(targetAngle) * imageCenterOffset -
          Math.sin(targetAngle) * imageYCenterOffset,
        this.cursorBox.y + Math.sin(targetAngle) * imageCenterOffset +
          Math.cos(targetAngle) * imageYCenterOffset,
      )
      .setRotation(targetAngle)
  }
}
