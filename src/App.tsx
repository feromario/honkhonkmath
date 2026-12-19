import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import './App.css'

const DEBUG_MODE = false

// creates scene for objects and behaviours
class NumberScene extends Phaser.Scene {
  private physicsNumber: Phaser.Types.Physics.Matter.MatterBody | null = null
  private cursorSquare: Phaser.GameObjects.Rectangle | null = null

  constructor() {
    super('NumberScene') // internal name for the scene
  }

  create() { // runs when scene starts
    // Zero gravity lets dynamic bodies move freely in any direction.
    this.matter.world.setBounds(0, 0, this.scale.width, this.scale.height)

    const centerX = this.scale.width / 2
    const centerY = this.scale.height / 2
    const getPanelScale = (width: number, height: number) =>
      Math.min(1, (width - 32) / 920, (height - 32) / 220)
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

    // The equals button will calculate once draggable number and operator pieces exist.
    equalsButton.on('pointerdown', () => {
      resultText.setFontSize('18px').setText('Add equation pieces')
    })

    // Keep objects at the size they had under FIT mode while the canvas resizes.
    const objectScale = Math.min(this.scale.width / 1600, this.scale.height / 1200)
    const panelWidth = 920 * getPanelScale(this.scale.width, this.scale.height)
    const panelHeight = 220 * getPanelScale(this.scale.width, this.scale.height)
    const spawnGap = Phaser.Math.Between(50, 260)
    const spawnSide = Phaser.Math.Between(0, 3)
    let numberX = centerX
    let numberY = centerY

    if (spawnSide === 0 || spawnSide === 1) {
      numberX = Phaser.Math.FloatBetween(centerX - panelWidth / 2, centerX + panelWidth / 2)
      numberY = centerY + (spawnSide === 0 ? -1 : 1) * (panelHeight / 2 + spawnGap)
    } else {
      numberX = centerX + (spawnSide === 2 ? -1 : 1) * (panelWidth / 2 + spawnGap)
      numberY = Phaser.Math.FloatBetween(centerY - panelHeight / 2, centerY + panelHeight / 2)
    }

    numberX = Phaser.Math.Clamp(numberX, 80, this.scale.width - 80)
    numberY = Phaser.Math.Clamp(numberY, 80, this.scale.height - 80)

    const number = this.add
      .text(
        numberX,
        numberY,
        '7',
        { fontFamily: 'Ranchers', fontSize: `${Math.round(144 * objectScale)}px`, color: '#131110' },
      )
      .setOrigin(0.5) // sets center of the text in the middle of it

    // A single, slightly smaller rectangle keeps the hitbox simple to adjust.
    this.physicsNumber = this.matter.add.gameObject(number, {
      isStatic: DEBUG_MODE,
      restitution: 1,
      friction: 0,
      frictionAir: 0,
      shape: {
        type: 'rectangle',
        width: 66 * objectScale,
        height: 112 * objectScale,
      },
    })
    number.setOrigin(0.5)

    this.scale.on(Phaser.Scale.Events.RESIZE, (gameSize: Phaser.Structs.Size) => {
      this.matter.world.setBounds(0, 0, gameSize.width, gameSize.height)
      panel.setPosition(gameSize.width / 2, gameSize.height / 2)
      panel.setScale(getPanelScale(gameSize.width, gameSize.height))
    })

    if (!DEBUG_MODE) {
      // A tiny random velocity and spin create a slow, steady space-like drift.
      const startingAngle = Phaser.Math.FloatBetween(0, Math.PI * 2)
      this.matter.setVelocity(
        this.physicsNumber,
        Math.cos(startingAngle) * 0.01,
        Math.sin(startingAngle) * 0.01,
      )
      this.matter.setAngularVelocity(this.physicsNumber, 0.0001)
    }

    // This static body follows the pointer and pushes dynamic bodies it overlaps.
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
