import { WorkoutModality } from './modality.model';
import { WorkoutStep } from './workout-plan.model';

export interface TimerState {
  modality: WorkoutModality;
  level: number;
  isLevel8: boolean;
  steps: WorkoutStep[];
  stepIndex: number;
  stepElapsedSec: number;
  totalElapsedSec: number;
  totalDurationSec: number;
  paused: boolean;
  completed: boolean;
}

export interface StepSegmentProgress {
  kind: WorkoutStep['kind'];
  widthPercent: number;
  fillPercent: number;
}
