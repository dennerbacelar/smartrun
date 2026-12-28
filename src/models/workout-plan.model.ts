import { ModalityMeta, WorkoutModality } from './modality.model';

export type LevelType = 'interval' | 'continuous' | 'distance5k';
export type StepKind = 'warmup' | 'effort' | 'recovery';

export interface WorkoutLevel {
  level: number;
  runMin: number;
  walkMin: number;
  repeats: number;
  type: LevelType;
  summary: string;
}

export interface WorkoutPlan extends ModalityMeta {
  id: WorkoutModality;
  levels: WorkoutLevel[];
}

export interface WorkoutStep {
  kind: StepKind;
  label: string;
  sublabel: string;
  durationSec: number;
  isOpen: boolean;
}
