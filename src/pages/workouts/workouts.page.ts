import { Component, computed, inject, signal } from '@angular/core';
import {
  ManualLogModalComponent,
  ManualLogResult,
} from '@components/manual-log-modal/manual-log-modal.component';
import { WorkoutModality } from '@models/modality.model';
import { CalendarService, WEEKDAY_MON_FIRST } from '@service/calendar.service';
import { WorkoutPlanService } from '@service/workout-plan.service';
import { WorkoutStorageService } from '@service/workout-storage.service';

@Component({
  selector: 'sr-workouts-page',
  standalone: true,
  imports: [ManualLogModalComponent],
  templateUrl: './workouts.page.html',
  styleUrl: './workouts.page.scss',
})
export class WorkoutsPage {
  private readonly storage = inject(WorkoutStorageService);
  private readonly calendar = inject(CalendarService);
  private readonly plans = inject(WorkoutPlanService);

  private readonly today = this.calendar.getToday();

  readonly weekdays = WEEKDAY_MON_FIRST;
  readonly calendarMode = signal<'month' | 'year'>('month');
  readonly viewYear = signal<number>(this.today.getFullYear());
  readonly viewMonth = signal<number>(this.today.getMonth());
  readonly selectedDateKey = signal<string>(this.calendar.toDateKey(this.today));
  readonly showManualModal = signal<boolean>(false);

  readonly monthLabel = computed(
    () => `${this.calendar.getMonthName(this.viewMonth())}, ${this.viewYear()}`
  );

  readonly stats = computed(() => {
    this.storage.workouts();
    return this.calendar.getStats(this.viewYear());
  });

  readonly monthGrid = computed(() => {
    this.storage.workouts();
    return this.calendar.getMonthGrid(this.viewYear(), this.viewMonth());
  });

  readonly yearMonths = computed(() => {
    this.storage.workouts();
    return this.calendar.getYearMonths(this.viewYear());
  });

  readonly selectedDateLabel = computed(() =>
    this.calendar.formatLongDate(this.selectedDateKey())
  );

  readonly selectedDayWorkouts = computed(() => {
    this.storage.workouts();
    return this.storage.getWorkoutsByDate(this.selectedDateKey());
  });

  setMode(mode: 'month' | 'year'): void {
    this.calendarMode.set(mode);
  }

  prevMonth(): void {
    if (this.viewMonth() === 0) {
      this.viewMonth.set(11);
      this.viewYear.update((y) => y - 1);
    } else {
      this.viewMonth.update((m) => m - 1);
    }
  }

  nextMonth(): void {
    if (this.viewMonth() === 11) {
      this.viewMonth.set(0);
      this.viewYear.update((y) => y + 1);
    } else {
      this.viewMonth.update((m) => m + 1);
    }
  }

  changeYear(delta: number): void {
    this.viewYear.update((y) => y + delta);
  }

  selectDate(dateKey: string | null): void {
    if (dateKey) {
      this.selectedDateKey.set(dateKey);
    }
  }

  openMonthFromYear(monthIndex: number): void {
    this.viewMonth.set(monthIndex);
    this.calendarMode.set('month');
  }

  getModalityName(modality: WorkoutModality): string {
    return this.plans.getPlan(modality).name;
  }

  formatDurationMinutes(sec: number): number {
    return Math.max(1, Math.round(sec / 60));
  }

  pad2(n: number): string {
    return String(n).padStart(2, '0');
  }

  onManualSave(result: ManualLogResult): void {
    this.storage.addWorkout({
      date: this.selectedDateKey(),
      modality: result.modality,
      level: result.level,
      durationSec: result.durationSec,
    });
    this.showManualModal.set(false);
  }

  removeWorkout(id: string): void {
    this.storage.removeWorkout(id);
  }
}
