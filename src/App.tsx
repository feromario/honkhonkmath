import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import './App.css'

// creates scene for objects and behaviours
class NumberScene extends Phaser.Scene {
  private physicsNumber: Phaser.Types.Physics.Matter.MatterBody | null = null
  private cursorSquare: Phaser.GameObjects.Rectangle | null = null

  constructor() {
    super('NumberScene') // internal name for the scene
  }

  create() { // runs when scene starts
    // Zero gravity lets the number keep moving in any direction.
    this.matter.world.setBounds(0, 0, this.scale.width, this.scale.height)

    const number = this.add
      .text(
        this.scale.width / 2,
        this.scale.height / 2,
        '7',
        { fontFamily: 'Ranchers', fontSize: '144px', color: '#131110' },
      )
      .setOrigin(0.5) // sets center of the text in the middle of it

    // Give the number a physics body that bounces off the world bounds.
    this.physicsNumber = this.matter.add.gameObject(number, {
      restitution: 1,
      friction: 0,
      frictionAir: 0,
    })

    // A tiny random velocity and spin create a slow, steady space-like drift.
    const startingAngle = Phaser.Math.FloatBetween(0, Math.PI * 2)
    this.matter.setVelocity(
      this.physicsNumber,
      Math.cos(startingAngle) * 0.01,
      Math.sin(startingAngle) * 0.01,
    )
    this.matter.setAngularVelocity(this.physicsNumber, 0.0001)

    // This static body follows the pointer and pushes dynamic bodies it overlaps.
    const pointer = this.input.activePointer
    const cursorSquare = this.add
      .rectangle(pointer.worldX, pointer.worldY, 32, 32, 0xf59e0b)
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
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        physics: {
          default: 'matter',
          matter: { gravity: { x: 0, y: 0 } },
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
