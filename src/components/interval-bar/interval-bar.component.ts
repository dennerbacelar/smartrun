import { Component, computed, inject, input } from '@angular/core';
import { WorkoutModality } from '@models/modality.model';
import { StepSegmentProgress } from '@models/timer-state.model';
import { WorkoutPlanService } from '@service/workout-plan.service';

@Component({
  selector: 'sr-interval-bar',
  standalone: true,
  templateUrl: './interval-bar.component.html',
  styleUrl: './interval-bar.component.scss',
})
export class IntervalBarComponent {
  private readonly plans = inject(WorkoutPlanService);

  /** Modo prévia (Home / Seleção): passa modalidade + nível */
  readonly modality = input<WorkoutModality>('esteira');
  readonly level = input<number>(1);

  /** Modo ao vivo (Cronômetro): passa segmentos com preenchimento dinâmico */
  readonly liveSegments = input<StepSegmentProgress[] | null>(null);

  readonly isDistance5kPreview = computed(() => {
    if (this.liveSegments() !== null) {
      return false;
    }
    return this.plans.getLevel(this.modality(), this.level()).type === 'distance5k';
  });

  readonly segments = computed<StepSegmentProgress[]>(() => {
    const live = this.liveSegments();
    if (live !== null) {
      return live;
    }
    const steps = this.plans.buildSteps(this.modality(), this.level());
    const total = steps.reduce((acc, s) => acc + s.durationSec, 0);
    if (total <= 0) {
      return [];
    }
    return steps.map((s) => ({
      kind: s.kind,
      widthPercent: (s.durationSec / total) * 100,
      fillPercent: 100,
    }));
  });
}
