/** First-run gameplay instructions displayed over the game canvas. */
import './InstructionsModal.css'

type InstructionsModalProps = {
  /** Called after the player dismisses the instructions. */
  onContinue: () => void
}

/** Renders the accessible instructions dialog and its continue action. */
export function InstructionsModal({ onContinue }: InstructionsModalProps) {
  return (
    <div className="instructions-overlay">
      {/* Expose dialog semantics and a stable accessible name to assistive technology. */}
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
            {/* Visual step markers are decorative; list semantics supply the numbering. */}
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
        {/* Let the app shell own visibility state instead of duplicating it here. */}
        <button
          className="instructions-continue"
          type="button"
          onClick={onContinue}
        >
          CONTINUE
        </button>
      </section>
    </div>
  )
}
