import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IntervalBarComponent } from '@components/interval-bar/interval-bar.component';
import { WorkoutModality } from '@models/modality.model';
import { CalendarService } from '@service/calendar.service';
import { WorkoutPlanService } from '@service/workout-plan.service';
import { WorkoutStorageService } from '@service/workout-storage.service';

@Component({
  selector: 'sr-home-page',
  standalone: true,
  imports: [RouterLink, IntervalBarComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
})
export class HomePage {
  private readonly router = inject(Router);
  private readonly storage = inject(WorkoutStorageService);
  private readonly calendar = inject(CalendarService);
  private readonly plans = inject(WorkoutPlanService);

  readonly today = this.calendar.getToday();
  readonly monthHeader = `${this.calendar.getMonthName(this.today.getMonth())}, ${this.today.getFullYear()}`;

  readonly modality = this.storage.selectedModality;
  readonly currentPlan = computed(() => this.plans.getPlan(this.modality()));

  readonly weekDays = computed(() => {
    this.storage.workouts();
    return this.calendar.getCurrentWeekDays();
  });

  readonly stats = computed(() => {
    this.storage.workouts();
    return this.calendar.getStats(this.today.getFullYear());
  });

  readonly todayCompleted = computed(() =>
    this.weekDays().some((day) => day.isToday && day.completed)
  );

  readonly lastWorkout = computed(() => {
    this.storage.workouts();
    return this.storage.getLastPerformedWorkout(this.modality());
  });

  readonly displayLevel = computed(() => {
    const last = this.lastWorkout();
    return this.plans.getLevel(this.modality(), last ? last.level : 1);
  });

  readonly displayTotalMinutes = computed(() =>
    this.plans.getLevelTotalMinutes(this.displayLevel())
  );

  readonly lastWorkoutDateLabel = computed(() => {
    const last = this.lastWorkout();
    return last ? this.calendar.formatRelativeDate(last.date) : null;
  });

  selectModality(modality: WorkoutModality): void {
    this.storage.setModality(modality);
  }

  startFlow(): void {
    void this.router.navigate(['/selecionar-treino']);
  }
}
