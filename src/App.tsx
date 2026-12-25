import { useEffect, useRef, useState } from 'react'
import { createNumberGame } from './game/createNumberGame'
import { InstructionsModal } from './components/InstructionsModal'
import './App.css'

function App() {
  const gameContainer = useRef<HTMLDivElement>(null)
  const [showInstructions, setShowInstructions] = useState(true)

  useEffect(() => {
    const container = gameContainer.current
    if (!container) return

    let game: ReturnType<typeof createNumberGame> | undefined
    let cancelled = false

    const startGame = async () => {
      await document.fonts.load('144px Ranchers', '7')
      if (cancelled) return

      game = createNumberGame(container)
    }

    void startGame().catch((error: unknown) => {
      console.error('Could not load the font or start the Phaser game.', error)
    })

    return () => {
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
      {showInstructions && (
        <InstructionsModal onContinue={() => setShowInstructions(false)} />
      )}
    </>
  )
}

export default App
