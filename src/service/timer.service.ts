import { Injectable, computed, inject, signal } from '@angular/core';
import { WorkoutModality } from '@models/modality.model';
import { StepSegmentProgress, TimerState } from '@models/timer-state.model';
import { WorkoutRecord } from '@models/workout-record.model';
import { AudioFeedbackService } from './audio-feedback.service';
import { CalendarService } from './calendar.service';
import { WakeLockService } from './wake-lock.service';
import { WorkoutPlanService } from './workout-plan.service';
import { WorkoutStorageService } from './workout-storage.service';

@Injectable({ providedIn: 'root' })
export class TimerService {
  private readonly plans = inject(WorkoutPlanService);
  private readonly storage = inject(WorkoutStorageService);
  private readonly calendar = inject(CalendarService);
  private readonly audio = inject(AudioFeedbackService);
  private readonly wakeLock = inject(WakeLockService);

  private readonly stateSignal = signal<TimerState | null>(null);
  private tickIntervalId: ReturnType<typeof setInterval> | null = null;
  private lastTickAt = 0;
  private lastBeepSecond: number | null = null;
  private onCompleteCallback: ((record: WorkoutRecord) => void) | null = null;

  readonly state = this.stateSignal.asReadonly();

  readonly currentStep = computed(() => {
    const s = this.stateSignal();
    return s ? s.steps[s.stepIndex] : null;
  });

  readonly nextStep = computed(() => {
    const s = this.stateSignal();
    return s && s.stepIndex + 1 < s.steps.length ? s.steps[s.stepIndex + 1] : null;
  });

  readonly overallProgressPercent = computed(() => {
    const s = this.stateSignal();
    if (!s || s.isLevel8 || s.totalDurationSec <= 0) {
      return 0;
    }
    return Math.min(100, Math.round((s.totalElapsedSec / s.totalDurationSec) * 100));
  });

  readonly segmentsProgress = computed<StepSegmentProgress[]>(() => {
    const s = this.stateSignal();
    if (!s || s.isLevel8 || s.totalDurationSec <= 0) {
      return [];
    }

    return s.steps.map((step, idx) => {
      const widthPercent = (step.durationSec / s.totalDurationSec) * 100;
      let fillPercent = 0;
      if (idx < s.stepIndex) {
        fillPercent = 100;
      } else if (idx === s.stepIndex && step.durationSec > 0) {
        fillPercent = Math.min(100, (s.stepElapsedSec / step.durationSec) * 100);
      }
      return { kind: step.kind, widthPercent, fillPercent };
    });
  });

  start(
    modality: WorkoutModality,
    levelNumber: number,
    onComplete: (record: WorkoutRecord) => void
  ): void {
    this.stopInterval();
    const steps = this.plans.buildSteps(modality, levelNumber);
    const totalDurationSec = steps.reduce((acc, item) => acc + item.durationSec, 0);

    this.onCompleteCallback = onComplete;
    this.lastBeepSecond = null;
    this.stateSignal.set({
      modality,
      level: levelNumber,
      isLevel8: levelNumber === 8,
      steps,
      stepIndex: 0,
      stepElapsedSec: 0,
      totalElapsedSec: 0,
      totalDurationSec,
      paused: false,
      completed: false,
    });

    void this.wakeLock.request();
    this.audio.playStageChange();
    this.audio.announceStep(steps[0], modality);

    this.lastTickAt = performance.now();
    this.tickIntervalId = setInterval(() => this.tick(), 100);
  }

  togglePause(): void {
    const current = this.stateSignal();
    if (!current || current.completed) {
      return;
    }
    const nextPaused = !current.paused;
    this.stateSignal.set({ ...current, paused: nextPaused });
    if (!nextPaused) {
      this.lastTickAt = performance.now();
    }
  }

  setPaused(paused: boolean): void {
    const current = this.stateSignal();
    if (!current || current.completed || current.paused === paused) {
      return;
    }
    this.stateSignal.set({ ...current, paused });
    if (!paused) {
      this.lastTickAt = performance.now();
    }
  }

  skipStep(): void {
    const current = this.stateSignal();
    if (!current || current.isLevel8) {
      return;
    }
    this.advanceStep(true);
  }

  finishOpenWorkout(): void {
    const current = this.stateSignal();
    if (!current) {
      return;
    }
    this.completeWorkout();
  }

  cancel(): void {
    this.stopInterval();
    this.audio.cancelSpeech();
    void this.wakeLock.release();
    this.onCompleteCallback = null;
    this.stateSignal.set(null);
  }

  formatMMSS(seconds: number): string {
    const rounded = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(rounded / 60);
    const secs = rounded % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  private tick(): void {
    const current = this.stateSignal();
    const now = performance.now();
    const dt = Math.min(1, (now - this.lastTickAt) / 1000);
    this.lastTickAt = now;

    if (!current || current.paused || current.completed) {
      return;
    }

    const step = current.steps[current.stepIndex];
    const nextStepElapsed = current.stepElapsedSec + dt;
    const nextTotalElapsed = current.totalElapsedSec + dt;

    if (!step.isOpen) {
      const remaining = Math.ceil(step.durationSec - nextStepElapsed);
      if (remaining <= 3 && remaining >= 1 && remaining !== this.lastBeepSecond) {
        this.lastBeepSecond = remaining;
        this.audio.playCountdownBeep();
      }
      if (nextStepElapsed >= step.durationSec) {
        this.stateSignal.set({
          ...current,
          stepElapsedSec: step.durationSec,
          totalElapsedSec: nextTotalElapsed,
        });
        this.advanceStep(false);
        return;
      }
    }

    this.stateSignal.set({
      ...current,
      stepElapsedSec: nextStepElapsed,
      totalElapsedSec: nextTotalElapsed,
    });
  }

  private advanceStep(manualSkip: boolean): void {
    const current = this.stateSignal();
    if (!current) {
      return;
    }

    const activeStep = current.steps[current.stepIndex];
    let totalElapsed = current.totalElapsedSec;
    if (manualSkip && !activeStep.isOpen) {
      totalElapsed += Math.max(0, activeStep.durationSec - current.stepElapsedSec);
    }

    if (current.stepIndex + 1 < current.steps.length) {
      const nextIndex = current.stepIndex + 1;
      this.lastBeepSecond = null;
      this.stateSignal.set({
        ...current,
        stepIndex: nextIndex,
        stepElapsedSec: 0,
        totalElapsedSec: totalElapsed,
      });
      this.audio.playStageChange();
      this.audio.announceStep(current.steps[nextIndex], current.modality);
      return;
    }

    this.completeWorkout();
  }

  private completeWorkout(): void {
    const current = this.stateSignal();
    if (!current) {
      return;
    }

    this.stopInterval();
    void this.wakeLock.release();

    const record = this.storage.addWorkout({
      date: this.calendar.toDateKey(this.calendar.getToday()),
      modality: current.modality,
      level: current.level,
      durationSec: Math.max(60, Math.round(current.totalElapsedSec)),
    });

    this.stateSignal.set({ ...current, completed: true });
    this.audio.playCompleteChime();
    this.audio.announceComplete();

    const callback = this.onCompleteCallback;
    this.onCompleteCallback = null;
    this.stateSignal.set(null);
    callback?.(record);
  }

  private stopInterval(): void {
    if (this.tickIntervalId !== null) {
      clearInterval(this.tickIntervalId);
      this.tickIntervalId = null;
    }
  }
}
