import './ActionButtons.css';

interface ActionButtonsProps {
  onRun: () => void;
  onReset: () => void;
  onNextLevel?: () => void;
  isRunning: boolean;
  showNextLevel: boolean;
  hasNextLevel: boolean;
}

export function ActionButtons({
  onRun,
  onReset,
  onNextLevel,
  isRunning,
  showNextLevel,
  hasNextLevel,
}: ActionButtonsProps) {
  return (
    <div className="action-buttons">
      {showNextLevel && hasNextLevel && onNextLevel ? (
        <button
          className="btn-pill btn-primary"
          onClick={onNextLevel}
          disabled={isRunning}
        >
          <NextIcon />
          Next Level
        </button>
      ) : (
        <button
          className="btn-pill btn-primary"
          onClick={onRun}
          disabled={isRunning}
        >
          {isRunning ? (
            <>
              <span className="spinner" />
              Running…
            </>
          ) : (
            <>
              <PlayIcon />
              Run Code
            </>
          )}
        </button>
      )}

      <button
        className="btn-pill btn-secondary"
        onClick={onReset}
        disabled={isRunning}
      >
        <ResetIcon />
        Reset
      </button>
    </div>
  );
}

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M4 2.5v11l9-5.5-9-5.5z" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2 8a6 6 0 1 1 1.5 4" strokeLinecap="round" />
      <path d="M2 12V8h4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M6 3l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
