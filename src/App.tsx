import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import './App.css'

const DEBUG_MODE = false

type EquationToken = {
  value: string
  kind: 'number' | 'operator'
  object: Phaser.GameObjects.Text
  body: Phaser.Types.Physics.Matter.MatterBody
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
  private cursorSquare: Phaser.GameObjects.Rectangle | null = null

  constructor() {
    super('NumberScene') // internal name for the scene
  }

  create() { // runs when scene starts
    // With no gravity, each token stays at rest until a collision moves it.
    this.matter.world.setBounds(0, 0, this.scale.width, this.scale.height)

    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2
    const panel = this.add.container(centerX, centerY)
      .setScale(getPanelScale(this.scale.width, this.scale.height))

    // Draw the centered construction panel and its empty input area.
    const panelGraphics = this.add.graphics()
    panelGraphics.fillStyle(0xf8fafc, 0.95)
    panelGraphics.fillRoundedRect(-460, -110, 920, 220, 18)
    panelGraphics.lineStyle(3, 0x374151, 1)
    panelGraphics.strokeRoundedRect(-460, -110, 920, 220, 18)
    panelGraphics.fillStyle(0xffffff, 1)
    panelGraphics.fillRoundedRect(-436, -58, 570, 136, 10)
    panelGraphics.lineStyle(2, 0x9ca3af, 1)
    panelGraphics.strokeRoundedRect(-436, -58, 570, 136, 10)
    panel.add(panelGraphics)

    const constructionLabel = this.add.text(-151, -84, 'CONSTRUCTION ZONE', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#374151',
    }).setOrigin(0.5)
    panel.add(constructionLabel)

    const equalsButton = this.add.rectangle(202, 0, 88, 88, 0xf59e0b)
      .setStrokeStyle(3, 0x374151)
      .setInteractive({ useHandCursor: true })
    panel.add(equalsButton)

    const equalsLabel = this.add.text(202, 0, '=', {
      fontFamily: 'Ranchers',
      fontSize: '52px',
      color: '#131110',
    }).setOrigin(0.5)
    panel.add(equalsLabel)

    const resultBox = this.add.rectangle(353, 12, 166, 100, 0xffffff)
      .setStrokeStyle(2, 0x9ca3af)
    panel.add(resultBox)

    const resultLabel = this.add.text(353, -54, 'RESULT', {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#374151',
    }).setOrigin(0.5)
    panel.add(resultLabel)

    const resultText = this.add.text(353, 12, '?', {
      fontFamily: 'Ranchers',
      fontSize: '42px',
      color: '#131110',
    }).setOrigin(0.5)
    panel.add(resultText)

    equalsButton.on('pointerdown', () => {
      const currentPanelScale = getPanelScale(this.scale.width, this.scale.height)
      const zoneLeft = this.scale.width / 2 - 436 * currentPanelScale
      const zoneRight = this.scale.width / 2 + 134 * currentPanelScale
      const zoneTop = this.scale.height / 2 - 58 * currentPanelScale
      const zoneBottom = this.scale.height / 2 + 78 * currentPanelScale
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

      const body = this.matter.add.gameObject(object, {
        isStatic: DEBUG_MODE,
        density: 0.02,
        restitution: 0.05,
        friction: 0.1,
        frictionAir: 0.04,
        shape: { type: 'rectangle', width, height },
      })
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
      panel.setPosition(gameSize.width / 2, gameSize.height / 2)
      panel.setScale(getPanelScale(gameSize.width, gameSize.height))
    })

    // This dynamic body follows the pointer and pushes tokens it overlaps.
    const pointer = this.input.activePointer
    const cursorSquare = this.add
      .rectangle(pointer.worldX, pointer.worldY, 32 * objectScale, 32 * objectScale, 0xf59e0b)
      .setDepth(1)
    this.cursorSquare = cursorSquare
    this.matter.add.gameObject(cursorSquare, {
      density: 0.01,
      friction: 0,
      frictionAir: 0,
    })
  }

  update() {
    const panelScale = getPanelScale(this.scale.width, this.scale.height)
    const zoneLeft = this.scale.width / 2 - 436 * panelScale
    const zoneRight = this.scale.width / 2 + 134 * panelScale
    const zoneTop = this.scale.height / 2 - 58 * panelScale
    const zoneBottom = this.scale.height / 2 + 78 * panelScale
    const now = this.time.now

    for (const token of this.tokens) {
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

    if (!this.cursorSquare) return

    const pointer = this.input.activePointer
    const deltaX = pointer.worldX - this.cursorSquare.x
    const deltaY = pointer.worldY - this.cursorSquare.y
    const maxSpeed = 12

    // Chasing with velocity lets the square transfer impact instead of teleporting.
    this.matter.setVelocity(
      this.cursorSquare,
      Phaser.Math.Clamp(deltaX * 0.35, -maxSpeed, maxSpeed),
      Phaser.Math.Clamp(deltaY * 0.35, -maxSpeed, maxSpeed),
    )
  }
}

function App() {
  const gameContainer = useRef<HTMLDivElement>(null) // reference to main where phaser canvas will be mounted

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
    <main className="game-screen" ref={gameContainer} /> // main container for the Phaser canvas
  )
}

export default App
