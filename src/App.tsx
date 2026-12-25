/** React shell for the Phaser game and its first-run instructions. */
import { useEffect, useRef, useState } from 'react'
import { createNumberGame } from './game/createNumberGame'
import { InstructionsModal } from './components/InstructionsModal'
import './App.css'

/** Mounts the game after its font is ready and disposes it with the React tree. */
function App() {
  // Phaser owns the canvas element rendered inside this stable React node.
  const gameContainer = useRef<HTMLDivElement>(null)
  // Keep the game visible beneath the instructions while suppressing it from assistive tech.
  const [showInstructions, setShowInstructions] = useState(true)

  // Create the imperative Phaser instance once, then tear it down with this React instance.
  useEffect(() => {
    const container = gameContainer.current
    if (!container) return

    let game: ReturnType<typeof createNumberGame> | undefined
    let cancelled = false

    /** Phaser measures text during setup, so defer startup until font loading completes. */
    const startGame = async () => {
      await document.fonts.load('144px Ranchers', '7')
      if (cancelled) return

      game = createNumberGame(container)
    }

    void startGame().catch((error: unknown) => {
      // Surface startup failures instead of leaving a blank game area without explanation.
      console.error('Could not load the font or start the Phaser game.', error)
    })

    return () => {
      // StrictMode/unmount can run cleanup while the font-loading promise is still pending.
      cancelled = true
      game?.destroy(true)
    }
  }, [])

  return (
    <>
      <main
        className="game-screen"
        ref={gameContainer}
        aria-hidden={showInstructions}
      />
      {/* Keep the instructions mounted only until the player chooses to continue. */}
      {showInstructions && (
        <InstructionsModal onContinue={() => setShowInstructions(false)} />
      )}
    </>
  )
}

export default App
