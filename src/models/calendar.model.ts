export interface WeekDayItem {
  dateKey: string;
  dayNumber: number;
  weekdayLabel: string;
  isToday: boolean;
  isPlanned: boolean;
  completed: boolean;
}

export interface MonthDayItem {
  dateKey: string | null;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  completed: boolean;
}

export interface YearMonthSummary {
  year: number;
  monthIndex: number;
  monthName: string;
  isCurrentMonth: boolean;
  completedCount: number;
  days: MonthDayItem[];
}

export interface CalendarStats {
  weeklyStreak: number;
  yearlyWorkouts: number;
  currentWeekCompleted: number;
  weeklyGoal: number;
}
