import './InstructionsModal.css'

type InstructionsModalProps = {
  onContinue: () => void
}

export function InstructionsModal({ onContinue }: InstructionsModalProps) {
  return (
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
          onClick={onContinue}
        >
          CONTINUE
        </button>
      </section>
    </div>
  )
}
