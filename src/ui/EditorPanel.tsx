import { useState, useEffect, useCallback } from 'react';
import { CodeEditor } from './CodeEditor';
import { ActionButtons } from './ActionButtons';
import { LevelInfo } from './LevelInfo';
import { ExecutionStatus, type StatusType } from './ExecutionStatus';
import { CollectiblesHUD } from './CollectiblesHUD';
import { TutorialOverlay } from './TutorialOverlay';
import { ConfirmDialog } from './ConfirmDialog';
import { gameEvents } from '@game/events';
import type { LevelDefinition } from '@levels/schema';
import type { ExecutionResult } from '@levels/types';
import { getLevelByNumber, getNextLevel } from '@levels';
import './EditorPanel.css';

declare global {
  interface Window {
    executeCode?: (code: string) => Promise<ExecutionResult>;
    resetPlayer?: () => void;
    loadLevel?: (num: number) => void;
  }
}

export function EditorPanel() {
  const [level, setLevel] = useState<LevelDefinition | null>(null);
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<StatusType>('idle');
  const [statusMessage, setStatusMessage] = useState<string>();
  const [currentStep, setCurrentStep] = useState(0);
  const [totalSteps, setTotalSteps] = useState(0);

  const [hasNextLevel, setHasNextLevel] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText: string;
    variant: 'default' | 'danger';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    variant: 'default',
    onConfirm: () => {},
  });

  useEffect(() => {
    const initialLevel = getLevelByNumber(1);
    if (initialLevel) {
      setLevel(initialLevel);
      setCode(initialLevel.starterCode);
      setHasNextLevel(getNextLevel(1) !== undefined);
    }
  }, []);

  useEffect(() => {
    const unsubLevel = gameEvents.on('level:loaded', ({ level: loadedLevel }) => {
      setLevel(loadedLevel);
      setCode(loadedLevel.starterCode);
      setStatus('idle');
      setStatusMessage(undefined);
      setHasNextLevel(getNextLevel(loadedLevel.number) !== undefined);
    });

    const unsubStart = gameEvents.on('execution:start', ({ totalSteps: total }) => {
      setStatus('running');
      setTotalSteps(total);
      setCurrentStep(0);
      setStatusMessage(undefined);
    });

    const unsubStep = gameEvents.on('execution:step', ({ step }) => {
      setCurrentStep(step);
    });

    const unsubComplete = gameEvents.on('execution:complete', (result) => {
      if (result.reachedGoal) {
        setStatus('success');
        setStatusMessage(`🎉 Level complete in ${result.stepsUsed} steps!`);
      } else if (result.success && !result.reachedGoal) {
        setStatus('error');
        setStatusMessage(
          result.constraintViolation ??
          "Startly didn't reach the exit. Try adjusting your code!"
        );
      } else if (result.error) {
        setStatus('error');
        setStatusMessage(result.error);
      }
    });

    const unsubError = gameEvents.on('execution:error', ({ message }) => {
      setStatus('error');
      setStatusMessage(message);
    });

    const unsubReset = gameEvents.on('player:reset', () => {
      setStatus('idle');
      setStatusMessage(undefined);
    });

    return () => {
      unsubLevel();
      unsubStart();
      unsubStep();
      unsubComplete();
      unsubError();
      unsubReset();
    };
  }, []);

  const handleRun = async () => {
    setStatus('idle');
    setStatusMessage(undefined);

    if (!window.executeCode) {
      setStatus('error');
      setStatusMessage('Game not ready. Please refresh the page.');
      return;
    }

    try {
      const result = await window.executeCode(code);
      // Execution results are handled via events, but we check for immediate errors
      if (result && result.error && !result.success) {
        setStatus('error');
        setStatusMessage(result.error);
      }
    } catch (error) {
      setStatus('error');
      setStatusMessage(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const doReset = useCallback(() => {
    if (level) {
      setCode(level.starterCode);
    }
    setStatus('idle');
    setStatusMessage(undefined);
    setShowModal(false);

    if (window.resetPlayer) {
      window.resetPlayer();
    }
  }, [level]);

  const handleReset = useCallback(() => {
    // Check if code has been modified from starter
    if (level && code !== level.starterCode) {
      setConfirmDialog({
        isOpen: true,
        title: 'Reset Code?',
        message: 'This will reset your code to the starting template. Your changes will be lost.',
        confirmText: 'Reset',
        variant: 'danger',
        onConfirm: () => {
          setConfirmDialog((d) => ({ ...d, isOpen: false }));
          doReset();
        },
      });
    } else {
      doReset();
    }
  }, [level, code, doReset]);

  const handleNextLevel = useCallback(() => {
    if (!level) return;

    const next = getNextLevel(level.number);
    if (next && window.loadLevel) {
      window.loadLevel(next.number);
    }
  }, [level]);

  const handleCloseConfirm = useCallback(() => {
    setConfirmDialog((d) => ({ ...d, isOpen: false }));
  }, []);

  const handleTutorialComplete = useCallback(() => {}, []);

  const isRunning = status === 'running';

  if (!level) {
    return <div className="editor-panel">Loading...</div>;
  }

  return (
    <div className="editor-panel">
      <LevelInfo
        levelNumber={level.number}
        title={level.title}
        description={level.description}
      />

      <CollectiblesHUD level={level} />

      <ExecutionStatus
        status={status}
        message={statusMessage}
        step={currentStep}
        totalSteps={totalSteps}
      />

      <div className="editor-wrapper">
        <div className="editor-header">
          <span className="editor-title">Your Code</span>
          <span className="editor-lang">JavaScript</span>
        </div>
        <CodeEditor value={code} onChange={setCode} disabled={isRunning} />
      </div>

      <ActionButtons
        onRun={handleRun}
        onReset={handleReset}
        onNextLevel={handleNextLevel}
        isRunning={isRunning}
        showNextLevel={status === 'success'}
        hasNextLevel={hasNextLevel}
      />

      <TutorialOverlay
        levelNumber={level.number}
        onComplete={handleTutorialComplete}
      />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        variant={confirmDialog.variant}
        onConfirm={confirmDialog.onConfirm}
        onCancel={handleCloseConfirm}
      />
    </div>
  );
}
