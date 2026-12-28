import { Injectable } from '@angular/core';
import { WorkoutModality } from '@models/modality.model';
import { WorkoutLevel, WorkoutPlan, WorkoutStep } from '@models/workout-plan.model';

const WARMUP_SECONDS = 5 * 60;

@Injectable({ providedIn: 'root' })
export class WorkoutPlanService {
  private readonly plans: Record<WorkoutModality, WorkoutPlan> = {
    esteira: {
      id: 'esteira',
      name: 'Esteira',
      shortName: 'Esteira',
      warmupLabel: 'Aquecimento',
      warmupSublabel: 'Caminhada leve',
      effortLabel: 'Correr',
      recoveryLabel: 'Caminhar',
      levels: [
        { level: 1, runMin: 1, walkMin: 2, repeats: 8, type: 'interval', summary: 'Corre 1 min • Caminha 2 min (×8)' },
        { level: 2, runMin: 2, walkMin: 2, repeats: 6, type: 'interval', summary: 'Corre 2 min • Caminha 2 min (×6)' },
        { level: 3, runMin: 3, walkMin: 2, repeats: 5, type: 'interval', summary: 'Corre 3 min • Caminha 2 min (×5)' },
        { level: 4, runMin: 5, walkMin: 2, repeats: 4, type: 'interval', summary: 'Corre 5 min • Caminha 2 min (×4)' },
        { level: 5, runMin: 8, walkMin: 2, repeats: 3, type: 'interval', summary: 'Corre 8 min • Caminha 2 min (×3)' },
        { level: 6, runMin: 10, walkMin: 1, repeats: 3, type: 'interval', summary: 'Corre 10 min • Caminha 1 min (×3)' },
        { level: 7, runMin: 25, walkMin: 0, repeats: 1, type: 'continuous', summary: 'Corre 25 min sem parar' },
        { level: 8, runMin: 0, walkMin: 0, repeats: 1, type: 'distance5k', summary: 'Corre 5KM sem parar' },
      ],
    },
    bike: {
      id: 'bike',
      name: 'Bike Indoor',
      shortName: 'Bike',
      warmupLabel: 'Aquecimento',
      warmupSublabel: 'Giro leve',
      effortLabel: 'Pedalar Forte',
      recoveryLabel: 'Pedalar Leve',
      levels: [
        { level: 1, runMin: 1, walkMin: 2, repeats: 8, type: 'interval', summary: 'Forte 1 min • Leve 2 min (×8)' },
        { level: 2, runMin: 2, walkMin: 2, repeats: 6, type: 'interval', summary: 'Forte 2 min • Leve 2 min (×6)' },
        { level: 3, runMin: 3, walkMin: 2, repeats: 5, type: 'interval', summary: 'Forte 3 min • Leve 2 min (×5)' },
        { level: 4, runMin: 5, walkMin: 2, repeats: 4, type: 'interval', summary: 'Forte 5 min • Leve 2 min (×4)' },
        { level: 5, runMin: 8, walkMin: 2, repeats: 3, type: 'interval', summary: 'Forte 8 min • Leve 2 min (×3)' },
        { level: 6, runMin: 10, walkMin: 1, repeats: 3, type: 'interval', summary: 'Forte 10 min • Leve 1 min (×3)' },
        { level: 7, runMin: 25, walkMin: 0, repeats: 1, type: 'continuous', summary: 'Pedal contínuo 25 min sem parar' },
        { level: 8, runMin: 0, walkMin: 0, repeats: 1, type: 'distance5k', summary: 'Desafio 5KM sem parar' },
      ],
    },
  };

  getPlan(modality: WorkoutModality): WorkoutPlan {
    return this.plans[modality];
  }

  getLevel(modality: WorkoutModality, levelNumber: number): WorkoutLevel {
    const plan = this.plans[modality];
    return plan.levels.find((item) => item.level === levelNumber) ?? plan.levels[0];
  }

  getLevelTotalMinutes(level: WorkoutLevel): number | null {
    if (level.type === 'distance5k') {
      return null;
    }
    return 5 + (level.runMin + level.walkMin) * level.repeats;
  }

  buildSteps(modality: WorkoutModality, levelNumber: number): WorkoutStep[] {
    const plan = this.getPlan(modality);
    const level = this.getLevel(modality, levelNumber);

    const steps: WorkoutStep[] = [
      {
        kind: 'warmup',
        label: plan.warmupLabel,
        sublabel: plan.warmupSublabel,
        durationSec: WARMUP_SECONDS,
        isOpen: false,
      },
    ];

    if (level.type === 'interval') {
      for (let i = 1; i <= level.repeats; i++) {
        steps.push({
          kind: 'effort',
          label: plan.effortLabel,
          sublabel: `Série ${i} de ${level.repeats}`,
          durationSec: level.runMin * 60,
          isOpen: false,
        });
        steps.push({
          kind: 'recovery',
          label: plan.recoveryLabel,
          sublabel: `Recuperação ${i} de ${level.repeats}`,
          durationSec: level.walkMin * 60,
          isOpen: false,
        });
      }
    } else if (level.type === 'continuous') {
      steps.push({
        kind: 'effort',
        label: modality === 'esteira' ? 'Correr sem parar' : 'Pedalar sem parar',
        sublabel: '25 minutos contínuos',
        durationSec: 25 * 60,
        isOpen: false,
      });
    } else {
      steps.push({
        kind: 'effort',
        label: modality === 'esteira' ? 'Correr 5KM sem parar' : 'Desafio 5KM sem parar',
        sublabel: 'Toque em concluir ao atingir a meta',
        durationSec: 0,
        isOpen: true,
      });
    }

    return steps;
  }
}
