import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IntervalBarComponent } from '@components/interval-bar/interval-bar.component';
import { WorkoutModality } from '@models/modality.model';
import { WorkoutLevel } from '@models/workout-plan.model';
import { WorkoutPlanService } from '@service/workout-plan.service';
import { WorkoutStorageService } from '@service/workout-storage.service';

@Component({
  selector: 'sr-select-workout-page',
  standalone: true,
  imports: [IntervalBarComponent],
  templateUrl: './select-workout.page.html',
  styleUrl: './select-workout.page.scss',
})
export class SelectWorkoutPage {
  private readonly router = inject(Router);
  private readonly storage = inject(WorkoutStorageService);
  private readonly plans = inject(WorkoutPlanService);

  readonly modality = this.storage.selectedModality;
  readonly plan = computed(() => this.plans.getPlan(this.modality()));

  readonly lastPerformedLevel = computed(() => {
    this.storage.workouts();
    return this.storage.getLastPerformedWorkout(this.modality())?.level ?? 1;
  });

  selectModality(modality: WorkoutModality): void {
    this.storage.setModality(modality);
  }

  getTotalLabel(level: WorkoutLevel): string {
    const mins = this.plans.getLevelTotalMinutes(level);
    return mins ? `${mins} min` : '5 min + 5KM';
  }

  chooseLevel(levelNumber: number): void {
    void this.router.navigate(['/cronometro', this.modality(), levelNumber]);
  }

  goBack(): void {
    void this.router.navigate(['/inicio']);
  }
}
