import { useState, useEffect } from 'react';
import './TitleScreen.css';

interface TitleScreenProps {
  onStart: () => void;
}

export function TitleScreen({ onStart }: TitleScreenProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768 || 'ontouchstart' in window;
      setIsMobile(mobile);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleStart = () => {
    setIsVisible(false);
    setTimeout(onStart, 300);
  };

  if (!isVisible) return null;

  return (
    <div className="title-screen">
      <div className="title-content">
        <h1 className="title-text">Startly</h1>

        <div className="title-story">
          <p>
            Startly is a friendly ghost who wants to learn how to code. 
            But as a ghost, Startly can't use a keyboard or read books.
          </p>
          <p>
            Help Startly solve logic puzzles by writing simple commands. 
            Together, you'll learn to think like a programmer!
          </p>
        </div>

        {isMobile && (
          <div className="mobile-warning">
            <span className="warning-icon">💻</span>
            <p>For the best experience, please use a desktop computer with a keyboard.</p>
          </div>
        )}

        <button className="start-button" onClick={handleStart}>
          <span>Start Game</span>
          <span className="arrow">→</span>
        </button>

        <div className="powered-by">
          <span>A</span>
          <span className="startschool-brand">StartSchool</span>
          <span>Project</span>
        </div>
      </div>

      <div className="title-decoration">
        <div className="deco-grid" />
      </div>
    </div>
  );
}
