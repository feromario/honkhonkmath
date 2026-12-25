import { useEffect, useRef, useState } from 'react'
import Phaser from 'phaser'
import constructionPanelsImage from './assets/construction-panels.png'
import gameBackgroundImage from './assets/game-background.png'
import truckGrabbingImage from './assets/truck-grabbing.png'
import truckIdleImage from './assets/truck-idle.png'
import './App.css'

const DEBUG_MODE = false

type EquationToken = {
  value: string
  kind: 'number' | 'operator'
  object: Phaser.GameObjects.Text
  body: MatterJS.BodyType
  rotationToUpright: {
    startAngle: number
    rotationDelta: number
    startedAt: number
    duration: number
  } | null
}

type EquationEvaluation =
  | { valid: true; value: number }
  | { valid: false; message: string }

const evaluateEquation = (tokens: EquationToken[]): EquationEvaluation => {
  if (tokens.length === 0) {
    return { valid: false, message: 'Place tokens in zone' }
  }

  const operands: number[] = []
  const operators: string[] = []
  let currentDigits = ''

  // Adjacent digit tokens combine into one operand, such as 3 and 7 becoming 37.
  for (const token of tokens) {
    if (token.kind === 'number' && /^\d+$/.test(token.value)) {
      currentDigits += token.value
    } else if (
      token.kind === 'operator' &&
      ['+', '−', '×'].includes(token.value)
    ) {
      if (currentDigits.length === 0) {
        return { valid: false, message: 'Invalid equation' }
      }
      const operand = Number(currentDigits)
      if (!Number.isSafeInteger(operand)) {
        return { valid: false, message: 'Invalid equation' }
      }

      operands.push(operand)
      operators.push(token.value)
      currentDigits = ''
    } else {
      return { valid: false, message: 'Invalid equation' }
    }
  }

  if (currentDigits.length === 0) {
    return { valid: false, message: 'Invalid equation' }
  }
  const finalOperand = Number(currentDigits)
  if (!Number.isSafeInteger(finalOperand) || operators.length === 0) {
    return { valid: false, message: 'Invalid equation' }
  }
  operands.push(finalOperand)

  let total = 0
  let term = operands[0]
  let pendingAdditiveOperator = '+'

  for (let index = 0; index < operators.length; index += 1) {
    const operator = operators[index]
    const nextNumber = operands[index + 1]

    if (operator === '×') {
      term *= nextNumber
    } else {
      total += pendingAdditiveOperator === '−' ? -term : term
      term = nextNumber
      pendingAdditiveOperator = operator
    }
  }

  total += pendingAdditiveOperator === '−' ? -term : term
  return { valid: true, value: total }
}

const getPanelScale = (width: number, height: number) =>
  Math.min(1, (width - 32) / 920, (height - 32) / 220)

// creates scene for objects and behaviours
class NumberScene extends Phaser.Scene {
  private tokens: EquationToken[] = []
  private heldToken: EquationToken | null = null
  private heldTokenCollisionMask: number | null = null
  private grabFlashTimer: Phaser.Time.TimerEvent | null = null
  private cursorBox: Phaser.GameObjects.Rectangle | null = null
  private truckSprite: Phaser.GameObjects.Image | null = null
  private cursorHalfLength = 0
  private cursorGripOffset = 0
  private truckImageSize = 0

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
    panelArt.setDisplaySize(920, 920 * panelArt.height / panelArt.width)
    panel.add(panelArt)

    const constructionLabel = this.add.text(-215, -84, 'CONSTRUCTION ZONE', {
      fontFamily: 'Ranchers',
      fontSize: '16px',
      color: '#374151',
    }).setOrigin(0.5)
    panel.add(constructionLabel)

    const equalsButton = this.add.rectangle(131, 0, 140, 138, 0xffffff, 0)
      .setInteractive({ useHandCursor: true })
    panel.add(equalsButton)

    const resultLabel = this.add.text(350, -84, 'RESULT', {
      fontFamily: 'Ranchers',
      fontSize: '16px',
      color: '#374151',
    }).setOrigin(0.5)
    panel.add(resultLabel)

    const resultText = this.add.text(350, 0, '?', {
      fontFamily: 'Ranchers',
      fontSize: '42px',
      color: '#131110',
    }).setOrigin(0.5)
    panel.add(resultText)

    equalsButton.on('pointerdown', () => {
      const currentPanelScale = getPanelScale(this.scale.width, this.scale.height)
      const zoneLeft = this.scale.width / 2 - 448 * currentPanelScale
      const zoneRight = this.scale.width / 2 + 20 * currentPanelScale
      const zoneTop = this.scale.height / 2 - 58 * currentPanelScale
      const zoneBottom = this.scale.height / 2 + 58 * currentPanelScale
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
          .setFontSize('42px')
          .setColor('#131110')
          .setText(String(evaluation.value))
      } else {
        resultText
          .setFontSize('16px')
          .setColor('#b91c1c')
          .setText(evaluation.message)
      }
    })

    // Keep objects at the size they had under FIT mode while the canvas resizes.
    const objectScale = Math.min(this.scale.width / 1600, this.scale.height / 1200)
    const panelScale = getPanelScale(this.scale.width, this.scale.height)
    const panelWidth = 920 * panelScale
    const panelHeight = 220 * panelScale
    const panelLeft = centerX - panelWidth / 2
    const panelRight = centerX + panelWidth / 2
    const panelTop = centerY - panelHeight / 2
    const panelBottom = centerY + panelHeight / 2
    const tokenDefinitions: Array<Pick<EquationToken, 'value' | 'kind'>> = [
      { value: '7', kind: 'number' },
      { value: '1', kind: 'number' },
      { value: '2', kind: 'number' },
      { value: '3', kind: 'number' },
      { value: '4', kind: 'number' },
      { value: '5', kind: 'number' },
      { value: '−', kind: 'operator' },
      { value: '+', kind: 'operator' },
      { value: '×', kind: 'operator' },
    ]

    const addToken = (value: string, kind: EquationToken['kind'], x: number, y: number) => {
      const object = this.add
        .text(x, y, value, {
          fontFamily: 'Ranchers',
          fontSize: `${Math.round(144 * objectScale)}px`,
          color: '#131110',
        })
        .setOrigin(0.5)

      const width = kind === 'number'
        ? Math.max(30 * objectScale, Math.min(66 * objectScale, object.width * 0.8))
        : value === '−'
          ? 76 * objectScale
          : 72 * objectScale
      const height = kind === 'number'
        ? 112 * objectScale
        : value === '−'
          ? 28 * objectScale
          : 72 * objectScale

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

    const sideCounts = [0, 0, 0, 0]
    tokenDefinitions.forEach((_, index) => {
      sideCounts[index % 4] += 1
    })
    const sideSlots = [0, 0, 0, 0]
    const edgeMargin = 80 * objectScale
    const randomGap = (availableSpace: number) =>
      Phaser.Math.Between(50, Math.max(50, Math.min(260, availableSpace)))

    tokenDefinitions.forEach((token, index) => {
      const side = index % 4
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

    this.scale.on(Phaser.Scale.Events.RESIZE, (gameSize: Phaser.Structs.Size) => {
      this.matter.world.setBounds(0, 0, gameSize.width, gameSize.height)
      fitBackground(gameSize.width, gameSize.height)
      panel.setPosition(gameSize.width / 2, gameSize.height / 2)
      panel.setScale(getPanelScale(gameSize.width, gameSize.height))
    })

    // The truck faces right in its source image, with its nose toward the pointer.
    const pointer = this.input.activePointer
    this.truckImageSize = 184 * objectScale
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
    const pickupPadding = 12 * objectScale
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
            pickupDistance: tokenRadius + pickupPadding,
            isInFront: forwardDistance >= this.cursorHalfLength - pickupPadding,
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
  }

  update() {
    const panelScale = getPanelScale(this.scale.width, this.scale.height)
    const zoneLeft = this.scale.width / 2 - 448 * panelScale
    const zoneRight = this.scale.width / 2 + 20 * panelScale
    const zoneTop = this.scale.height / 2 - 58 * panelScale
    const zoneBottom = this.scale.height / 2 + 58 * panelScale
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

function App() {
  const gameContainer = useRef<HTMLDivElement>(null) // reference to main where phaser canvas will be mounted
  const [showInstructions, setShowInstructions] = useState(true)

  useEffect(() => { // runs after react renders
    const container = gameContainer.current
    if (!container) return

    let game: Phaser.Game | undefined
    let cancelled = false

    const startGame = async () => {
      // Canvas text uses the font available when Phaser first draws it.
      await document.fonts.load('144px Ranchers', '7')
      if (cancelled) return

      game = new Phaser.Game({ // creates the game instance
        type: Phaser.AUTO,
        // Render at 2x resolution so scaling the canvas looks sharper.
        width: 1600,
        height: 1200,
        backgroundColor: '#ffffff',
        parent: container,
        scale: {
          mode: Phaser.Scale.RESIZE,
        },
        physics: {
          default: 'matter',
          matter: { gravity: { x: 0, y: 0 }, debug: DEBUG_MODE },
        },
        scene: NumberScene,
      })
    }

    void startGame().catch((error: unknown) => {
      console.error('Could not load the font or start the Phaser game.', error)
    })

    return () => {
      cancelled = true
      game?.destroy(true) // destroys the game instance when the component unmounts
    }
  }, []) // empty dependency array ensures this effect runs only once after the initial render

  return (
    <>
      <main
        className="game-screen"
        ref={gameContainer}
        aria-hidden={showInstructions}
      />
      {showInstructions && (
        <div className="instructions-overlay">
          <section
            className="instructions-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="instructions-title"
          >
            <h1 className="instructions-title" id="instructions-title">
              HOW TO PLAY
            </h1>
            <ol className="instructions-list">
              <li>
                <span className="instruction-number" aria-hidden="true">1</span>
                <span>The truck follows your mouse.</span>
              </li>
              <li>
                <span className="instruction-number" aria-hidden="true">2</span>
                <span>Left-click to grab, click again to drop.</span>
              </li>
              <li>
                <span className="instruction-number" aria-hidden="true">3</span>
                <span>Put numbers in the Construction Zone, then click the equal sign "=" to see the result.</span>
              </li>
            </ol>
            <button
              className="instructions-continue"
              type="button"
              autoFocus
              onClick={() => setShowInstructions(false)}
            >
              CONTINUE
            </button>
          </section>
        </div>
      )}
    </>
  )
}

export default App
