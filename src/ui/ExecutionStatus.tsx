import './ExecutionStatus.css';

export type StatusType = 'idle' | 'running' | 'success' | 'error';

interface ExecutionStatusProps {
  status: StatusType;
  message?: string;
  step?: number;
  totalSteps?: number;
}

export function ExecutionStatus({
  status,
  message,
  step,
  totalSteps,
}: ExecutionStatusProps) {
  if (status === 'idle') {
    return null;
  }

  return (
    <div className={`execution-status status-${status}`}>
      {status === 'running' && (
        <>
          <span className="status-icon">
            <span className="spinner-small" />
          </span>
          <span className="status-text">
            Running step {step} of {totalSteps}…
          </span>
        </>
      )}

      {status === 'success' && (
        <>
          <span className="status-icon">✓</span>
          <span className="status-text">
            {message ?? 'Code executed successfully!'}
          </span>
        </>
      )}

      {status === 'error' && (
        <>
          <span className="status-icon">✕</span>
          <span className="status-text">{message ?? 'An error occurred'}</span>
        </>
      )}
    </div>
  );
}

