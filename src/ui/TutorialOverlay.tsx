import { useState, useEffect } from 'react';
import './TutorialOverlay.css';

interface TutorialStep {
  title: string;
  content: string;
  highlight?: 'editor' | 'canvas' | 'run';
}

const TUTORIALS: Record<number, TutorialStep[]> = {
  1: [
    {
      title: 'Welcome to Startly! 👋',
      content: 'Help the blue character reach the green goal by writing simple commands.',
    },
    {
      title: 'The Code Editor',
      content: 'Type commands here. R means "move right". Each R moves one tile.',
      highlight: 'editor',
    },
    {
      title: 'Run Your Code',
      content: 'Click "Run Code" to see your commands in action!',
      highlight: 'run',
    },
  ],
  2: [
    {
      title: 'New Direction! 🧭',
      content: 'Now you\'ll need to turn. Use D to move down.',
    },
    {
      title: 'Combine Commands',
      content: 'Write R to go right, then D to go down. The order matters!',
      highlight: 'editor',
    },
  ],
};

interface TutorialOverlayProps {
  levelNumber: number;
  onComplete: () => void;
}

export function TutorialOverlay({ levelNumber, onComplete }: TutorialOverlayProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const steps = TUTORIALS[levelNumber];

  useEffect(() => {
    // Check if tutorial was already shown for this level
    const shownKey = `tutorial-shown-${levelNumber}`;
    const wasShown = sessionStorage.getItem(shownKey);

    if (steps && !wasShown) {
      setIsVisible(true);
      setCurrentStep(0);
    }
  }, [levelNumber, steps]);

  if (!isVisible || !steps) return null;

  const step = steps[currentStep];
  if (!step) return null;

  const isLastStep = currentStep === steps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      sessionStorage.setItem(`tutorial-shown-${levelNumber}`, 'true');
      setIsVisible(false);
      onComplete();
    } else {
      setCurrentStep((s) => s + 1);
    }
  };

  const handleSkip = () => {
    sessionStorage.setItem(`tutorial-shown-${levelNumber}`, 'true');
    setIsVisible(false);
    onComplete();
  };

  return (
    <div className="tutorial-overlay">
      <div className={`tutorial-backdrop ${step.highlight ? `highlight-${step.highlight}` : ''}`} />

      <div className="tutorial-card">
        <div className="tutorial-progress">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`progress-dot ${i === currentStep ? 'active' : ''} ${i < currentStep ? 'done' : ''}`}
            />
          ))}
        </div>

        <h3 className="tutorial-title">{step.title}</h3>
        <p className="tutorial-content">{step.content}</p>

        <div className="tutorial-actions">
          <button className="tutorial-skip" onClick={handleSkip}>
            Skip Tutorial
          </button>
          <button className="tutorial-next" onClick={handleNext}>
            {isLastStep ? 'Got it!' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

