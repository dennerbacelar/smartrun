import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'inicio',
  },
  {
    path: 'inicio',
    loadComponent: () => import('@pages/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'selecionar-treino',
    loadComponent: () =>
      import('@pages/select-workout/select-workout.page').then((m) => m.SelectWorkoutPage),
  },
  {
    path: 'cronometro/:modality/:level',
    loadComponent: () => import('@pages/timer/timer.page').then((m) => m.TimerPage),
  },
  {
    path: 'concluido',
    loadComponent: () =>
      import('@pages/workout-complete/workout-complete.page').then((m) => m.WorkoutCompletePage),
  },
  {
    path: 'treinos',
    loadComponent: () => import('@pages/workouts/workouts.page').then((m) => m.WorkoutsPage),
  },
  {
    path: '**',
    redirectTo: 'inicio',
  },
];
