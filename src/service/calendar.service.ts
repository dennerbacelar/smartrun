import { Injectable, inject } from '@angular/core';
import {
  CalendarStats,
  MonthDayItem,
  WeekDayItem,
  YearMonthSummary,
} from '@models/calendar.model';
import { WorkoutStorageService } from './workout-storage.service';

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export const WEEKDAY_SUN_FIRST = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;
export const WEEKDAY_MON_FIRST = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private readonly storage = inject(WorkoutStorageService);

  getToday(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  toDateKey(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  parseDateKey(dateKey: string): Date {
    const [y, m, d] = dateKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  addDays(date: Date, delta: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
  }

  getMonthName(monthIndex: number): string {
    return MONTH_NAMES[monthIndex];
  }

  formatRelativeDate(dateKey: string): string {
    const today = this.getToday();
    if (dateKey === this.toDateKey(today)) {
      return 'Hoje';
    }
    if (dateKey === this.toDateKey(this.addDays(today, -1))) {
      return 'Ontem';
    }
    const date = this.parseDateKey(dateKey);
    return `${date.getDate()} de ${MONTH_NAMES[date.getMonth()].slice(0, 3)}`;
  }

  formatLongDate(dateKey: string): string {
    const today = this.getToday();
    if (dateKey === this.toDateKey(today)) {
      return 'Hoje';
    }
    const date = this.parseDateKey(dateKey);
    return `${date.getDate()} de ${MONTH_NAMES[date.getMonth()]}`;
  }

  getCurrentWeekDays(): WeekDayItem[] {
    const today = this.getToday();
    const todayKey = this.toDateKey(today);
    const weekStart = this.addDays(today, -today.getDay());
    const completedSet = this.getCompletedDateSet();

    const days: WeekDayItem[] = [];
    for (let i = 0; i < 7; i++) {
      const date = this.addDays(weekStart, i);
      const dateKey = this.toDateKey(date);
      const isToday = dateKey === todayKey;

      days.push({
        dateKey,
        dayNumber: date.getDate(),
        weekdayLabel: isToday ? 'Hoje' : WEEKDAY_SUN_FIRST[i],
        isToday,
        isPlanned: i === 1 || i === 3 || i === 5, // Seg, Qua, Sex (Sáb e Dom de folga)
        completed: completedSet.has(dateKey),
      });
    }
    return days;
  }

  getMonthGrid(year: number, monthIndex: number): MonthDayItem[] {
    const todayKey = this.toDateKey(this.getToday());
    const completedSet = this.getCompletedDateSet();
    const firstDay = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7; // Segunda-feira primeiro
    const prevMonthLastDay = new Date(year, monthIndex, 0).getDate();

    const cells: MonthDayItem[] = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      cells.push({
        dateKey: null,
        dayNumber: prevMonthLastDay - i,
        inCurrentMonth: false,
        isToday: false,
        completed: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = this.toDateKey(new Date(year, monthIndex, day));
      cells.push({
        dateKey,
        dayNumber: day,
        inCurrentMonth: true,
        isToday: dateKey === todayKey,
        completed: completedSet.has(dateKey),
      });
    }

    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - (startOffset + daysInMonth) + 1;
      cells.push({
        dateKey: null,
        dayNumber: nextDay,
        inCurrentMonth: false,
        isToday: false,
        completed: false,
      });
    }

    return cells;
  }

  getYearMonths(year: number): YearMonthSummary[] {
    const today = this.getToday();
    const currentMonth = today.getMonth();
    const completedSet = this.getCompletedDateSet();
    const todayKey = this.toDateKey(today);

    // Exibe todos os 12 meses do ano começando sempre pelo mês atual primeiro
    const orderedIndexes: number[] = [];
    for (let i = 0; i < 12; i++) {
      orderedIndexes.push((currentMonth + i) % 12);
    }

    return orderedIndexes.map((monthIndex, idx) => {
      const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
      const startOffset = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
      const days: MonthDayItem[] = [];
      let completedCount = 0;

      for (let i = 0; i < startOffset; i++) {
        days.push({
          dateKey: null,
          dayNumber: 0,
          inCurrentMonth: false,
          isToday: false,
          completed: false,
        });
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const dateKey = this.toDateKey(new Date(year, monthIndex, day));
        const completed = completedSet.has(dateKey);
        if (completed) {
          completedCount++;
        }
        days.push({
          dateKey,
          dayNumber: day,
          inCurrentMonth: true,
          isToday: dateKey === todayKey,
          completed,
        });
      }

      return {
        year,
        monthIndex,
        monthName: MONTH_NAMES[monthIndex],
        isCurrentMonth: idx === 0 && year === today.getFullYear(),
        completedCount,
        days,
      };
    });
  }

  getStats(year: number): CalendarStats {
    const weekDays = this.getCurrentWeekDays();
    const currentWeekCompleted = weekDays.filter((d) => d.completed).length;
    const yearlyWorkouts = this.storage
      .workouts()
      .filter((w) => w.date.startsWith(`${year}-`)).length;

    return {
      weeklyStreak: this.calculateWeeklyStreak(),
      yearlyWorkouts,
      currentWeekCompleted,
      weeklyGoal: 3,
    };
  }

  private getCompletedDateSet(): Set<string> {
    return new Set(this.storage.workouts().map((w) => w.date));
  }

  private calculateWeeklyStreak(): number {
    const completedSet = this.getCompletedDateSet();
    const today = this.getToday();

    const hasWorkoutInWeek = (sunday: Date): boolean => {
      for (let i = 0; i < 7; i++) {
        if (completedSet.has(this.toDateKey(this.addDays(sunday, i)))) {
          return true;
        }
      }
      return false;
    };

    let streak = 0;
    let cursor = this.addDays(today, -today.getDay());

    if (hasWorkoutInWeek(cursor)) {
      streak++;
    }
    cursor = this.addDays(cursor, -7);

    while (hasWorkoutInWeek(cursor) && streak < 104) {
      streak++;
      cursor = this.addDays(cursor, -7);
    }

    return streak;
  }
}
