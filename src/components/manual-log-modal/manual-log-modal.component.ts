import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WorkoutModality } from '@models/modality.model';
import { CalendarService } from '@service/calendar.service';
import { WorkoutPlanService } from '@service/workout-plan.service';

export interface ManualLogResult {
  modality: WorkoutModality;
  level: number;
  durationSec: number;
}

@Component({
  selector: 'sr-manual-log-modal',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './manual-log-modal.component.html',
  styleUrl: './manual-log-modal.component.scss',
})
export class ManualLogModalComponent {
  private readonly plans = inject(WorkoutPlanService);
  private readonly calendar = inject(CalendarService);

  readonly dateKey = input.required<string>();
  readonly closed = output<void>();
  readonly saved = output<ManualLogResult>();

  readonly modality = signal<WorkoutModality>('esteira');
  readonly level = signal<number>(1);

  readonly formattedDate = computed(() => this.calendar.formatLongDate(this.dateKey()));
  readonly availableLevels = computed(() => this.plans.getPlan(this.modality()).levels);

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  onModalityChange(value: WorkoutModality): void {
    this.modality.set(value);
  }

  onLevelChange(value: number | string): void {
    this.level.set(Number(value));
  }

  confirmSave(): void {
    const lvObj = this.plans.getLevel(this.modality(), this.level());
    const mins = this.plans.getLevelTotalMinutes(lvObj) ?? 32;
    this.saved.emit({
      modality: this.modality(),
      level: this.level(),
      durationSec: mins * 60,
    });
  }
}
