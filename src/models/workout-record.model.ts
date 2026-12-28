import { WorkoutModality } from './modality.model';

export interface WorkoutRecord {
  id: string;
  date: string; // YYYY-MM-DD
  modality: WorkoutModality;
  level: number;
  durationSec: number;
  completedAt: string; // ISO string
}

export interface AppPreferences {
  soundEnabled: boolean;
  voiceEnabled: boolean;
  selectedModality: WorkoutModality;
}

export interface PersistedAppData {
  workouts: WorkoutRecord[];
  preferences: AppPreferences;
}
