import './LevelInfo.css';

interface LevelInfoProps {
  levelNumber: number;
  title: string;
  description: string;
}

export function LevelInfo({ levelNumber, title, description }: LevelInfoProps) {
  return (
    <div className="level-info">
      <div className="level-badge">
        <span className="level-number">Level {levelNumber}</span>
      </div>
      <h2 className="level-title">{title}</h2>
      <p className="level-description">{description}</p>
    </div>
  );
}

