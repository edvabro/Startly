export type Direction = 'up' | 'down' | 'left' | 'right';

export interface MoveCommand {
  direction: Direction;
  step: number;
}

export interface TurnCommand {
  direction: Direction;
  step: number;
}

/** Result of executing moves */
export interface ExecutionResult {
  success: boolean;
  reachedGoal: boolean;
  error?: string;
  failedAtStep?: number;
  stepsUsed: number;
  collectiblesGathered: string[];
  finalX: number;
  finalY: number;
  constraintViolation?: string;
}
