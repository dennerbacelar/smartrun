export type WorkoutModality = 'esteira' | 'bike';

export interface ModalityMeta {
  id: WorkoutModality;
  name: string;
  shortName: string;
  warmupLabel: string;
  warmupSublabel: string;
  effortLabel: string;
  recoveryLabel: string;
}
