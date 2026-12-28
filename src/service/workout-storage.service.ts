import { Injectable, computed, signal } from '@angular/core';
import { WorkoutModality } from '@models/modality.model';
import { AppPreferences, PersistedAppData, WorkoutRecord } from '@models/workout-record.model';

const STORAGE_KEY = 'smartrun_data_v1';

const DEFAULT_PREFERENCES: AppPreferences = {
  soundEnabled: true,
  voiceEnabled: true,
  selectedModality: 'esteira',
};

@Injectable({ providedIn: 'root' })
export class WorkoutStorageService {
  private readonly store = signal<PersistedAppData>(this.loadFromStorage());
  private readonly latestCompleted = signal<WorkoutRecord | null>(null);

  readonly workouts = computed(() => this.store().workouts);
  readonly preferences = computed(() => this.store().preferences);
  readonly selectedModality = computed(() => this.store().preferences.selectedModality);
  readonly soundEnabled = computed(() => this.store().preferences.soundEnabled);
  readonly voiceEnabled = computed(() => this.store().preferences.voiceEnabled);
  readonly lastCompletedRecord = this.latestCompleted.asReadonly();

  addWorkout(entry: Omit<WorkoutRecord, 'id' | 'completedAt'>): WorkoutRecord {
    const record: WorkoutRecord = {
      ...entry,
      id: `sr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      completedAt: new Date().toISOString(),
    };

    this.store.update((current) => ({
      ...current,
      workouts: [...current.workouts, record],
    }));
    this.latestCompleted.set(record);
    this.persist();
    return record;
  }

  removeWorkout(id: string): void {
    this.store.update((current) => ({
      ...current,
      workouts: current.workouts.filter((item) => item.id !== id),
    }));
    this.persist();
  }

  getWorkoutsByDate(dateKey: string): WorkoutRecord[] {
    return this.store().workouts.filter((item) => item.date === dateKey);
  }

  getLastPerformedWorkout(modality?: WorkoutModality): WorkoutRecord | null {
    const list = this.store()
      .workouts.filter((item) => !modality || item.modality === modality)
      .slice()
      .sort((a, b) => {
        if (a.date !== b.date) {
          return b.date.localeCompare(a.date);
        }
        return b.completedAt.localeCompare(a.completedAt);
      });

    return list[0] ?? null;
  }

  setModality(modality: WorkoutModality): void {
    this.updatePreferences({ selectedModality: modality });
  }

  toggleSound(): boolean {
    const next = !this.store().preferences.soundEnabled;
    this.updatePreferences({ soundEnabled: next });
    return next;
  }

  toggleVoice(): boolean {
    const next = !this.store().preferences.voiceEnabled;
    this.updatePreferences({ voiceEnabled: next });
    return next;
  }

  private updatePreferences(partial: Partial<AppPreferences>): void {
    this.store.update((current) => ({
      ...current,
      preferences: { ...current.preferences, ...partial },
    }));
    this.persist();
  }

  private loadFromStorage(): PersistedAppData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { workouts: [], preferences: { ...DEFAULT_PREFERENCES } };
      }
      const parsed = JSON.parse(raw) as Partial<PersistedAppData>;
      return {
        workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
        preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences ?? {}) },
      };
    } catch {
      return { workouts: [], preferences: { ...DEFAULT_PREFERENCES } };
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.store()));
    } catch {
      // Ignora erro caso o navegador bloqueie o armazenamento local
    }
  }
}
