import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CalendarService } from '@service/calendar.service';
import { WorkoutPlanService } from '@service/workout-plan.service';
import { WorkoutStorageService } from '@service/workout-storage.service';

@Component({
  selector: 'sr-workout-complete-page',
  standalone: true,
  templateUrl: './workout-complete.page.html',
  styleUrl: './workout-complete.page.scss',
})
export class WorkoutCompletePage {
  private readonly router = inject(Router);
  private readonly storage = inject(WorkoutStorageService);
  private readonly calendar = inject(CalendarService);
  private readonly plans = inject(WorkoutPlanService);

  readonly record = computed(
    () => this.storage.lastCompletedRecord() ?? this.storage.getLastPerformedWorkout()
  );

  readonly modalityShortName = computed(() => {
    const rec = this.record();
    return rec ? this.plans.getPlan(rec.modality).shortName : 'Esteira';
  });

  readonly durationMinutes = computed(() => {
    const rec = this.record();
    return rec ? Math.max(1, Math.round(rec.durationSec / 60)) : 0;
  });

  readonly stats = computed(() => {
    this.storage.workouts();
    return this.calendar.getStats(this.calendar.getToday().getFullYear());
  });

  goHome(): void {
    void this.router.navigate(['/inicio'], { replaceUrl: true });
  }

  goWorkouts(): void {
    void this.router.navigate(['/treinos'], { replaceUrl: true });
  }
}
