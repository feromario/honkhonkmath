import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import './App.css'

// creates scene for objects and behaviours
class NumberScene extends Phaser.Scene {
  constructor() {
    super('NumberScene') // internal name for the scene
  }

  create() { // runs when scene starts
    this.add // the text's characteristics
      .text(
        this.scale.width / 2,
        this.scale.height / 2,
        '7',
        { fontFamily: 'Ranchers', fontSize: '144px', color: '#131110' },
      )
      .setOrigin(0.5) // sets center of the text in the middle of it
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
