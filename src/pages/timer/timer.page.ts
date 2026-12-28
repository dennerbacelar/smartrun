import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IntervalBarComponent } from '@components/interval-bar/interval-bar.component';
import { WorkoutModality } from '@models/modality.model';
import { AudioFeedbackService } from '@service/audio-feedback.service';
import { TimerService } from '@service/timer.service';
import { WorkoutPlanService } from '@service/workout-plan.service';
import { WorkoutStorageService } from '@service/workout-storage.service';

const RING_CIRCUMFERENCE = 2 * Math.PI * 96; // 603.19

@Component({
  selector: 'sr-timer-page',
  standalone: true,
  imports: [IntervalBarComponent],
  templateUrl: './timer.page.html',
  styleUrl: './timer.page.scss',
})
export class TimerPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly plans = inject(WorkoutPlanService);
  private readonly storage = inject(WorkoutStorageService);
  private readonly audio = inject(AudioFeedbackService);
  readonly timer = inject(TimerService);

  readonly showExitConfirm = signal(false);
  readonly soundEnabled = this.storage.soundEnabled;
  readonly voiceEnabled = this.storage.voiceEnabled;
  readonly ringCircumference = RING_CIRCUMFERENCE;

  readonly state = this.timer.state;
  readonly currentStep = this.timer.currentStep;
  readonly nextStep = this.timer.nextStep;
  readonly overallProgress = this.timer.overallProgressPercent;
  readonly segmentsProgress = this.timer.segmentsProgress;

  readonly planShortName = computed(() => {
    const s = this.state();
    return s ? this.plans.getPlan(s.modality).shortName : '';
  });

  readonly stageAccentColor = computed(() => {
    const step = this.currentStep();
    if (!step) return '#14D9C4';
    if (step.kind === 'warmup') return '#F59E0B';
    if (step.kind === 'effort') return '#14D9C4';
    return '#F2F4F7';
  });

  readonly mainTimeFormatted = computed(() => {
    const s = this.state();
    const step = this.currentStep();
    if (!s || !step) return '00:00';
    if (step.isOpen) {
      return this.timer.formatMMSS(s.stepElapsedSec);
    }
    return this.timer.formatMMSS(Math.max(0, step.durationSec - s.stepElapsedSec));
  });

  readonly ringDashOffset = computed(() => {
    const s = this.state();
    const step = this.currentStep();
    if (!s || !step) return 0;
    if (step.isOpen) {
      const pulse = (s.stepElapsedSec % 60) / 60;
      return RING_CIRCUMFERENCE * (1 - pulse);
    }
    const frac = step.durationSec > 0 ? Math.min(1, s.stepElapsedSec / step.durationSec) : 0;
    return RING_CIRCUMFERENCE * frac;
  });

  readonly totalElapsedFormatted = computed(() => {
    const s = this.state();
    return s ? this.timer.formatMMSS(s.totalElapsedSec) : '00:00';
  });

  readonly totalRemainingFormatted = computed(() => {
    const s = this.state();
    if (!s) return '00:00';
    return this.timer.formatMMSS(Math.max(0, s.totalDurationSec - s.totalElapsedSec));
  });

  ngOnInit(): void {
    const rawMod = this.route.snapshot.paramMap.get('modality');
    const modality: WorkoutModality = rawMod === 'bike' ? 'bike' : 'esteira';
    const rawLevel = Number(this.route.snapshot.paramMap.get('level') ?? 1);
    const level = Math.min(8, Math.max(1, Number.isNaN(rawLevel) ? 1 : rawLevel));

    this.timer.start(modality, level, () => {
      void this.router.navigate(['/concluido'], { replaceUrl: true });
    });
  }

  ngOnDestroy(): void {
    if (this.state() && !this.state()?.completed) {
      this.timer.cancel();
    }
  }

  toggleVoice(): void {
    const active = this.storage.toggleVoice();
    if (active) {
      this.audio.speak('Comando de voz ativado.');
    } else {
      this.audio.cancelSpeech();
    }
  }

  toggleSound(): void {
    this.storage.toggleSound();
  }

  requestExit(): void {
    this.timer.setPaused(true);
    this.showExitConfirm.set(true);
  }

  stayInWorkout(): void {
    this.showExitConfirm.set(false);
    this.timer.setPaused(false);
  }

  confirmExit(): void {
    this.showExitConfirm.set(false);
    this.timer.cancel();
    void this.router.navigate(['/inicio'], { replaceUrl: true });
  }
}
