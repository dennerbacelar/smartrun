import { Injectable, inject } from '@angular/core';
import { WorkoutModality } from '@models/modality.model';
import { WorkoutStep } from '@models/workout-plan.model';
import { WorkoutStorageService } from './workout-storage.service';

@Injectable({ providedIn: 'root' })
export class AudioFeedbackService {
  private readonly storage = inject(WorkoutStorageService);
  private audioCtx: AudioContext | null = null;

  playCountdownBeep(): void {
    this.playTone(520, 90, 'sine', 0.08);
  }

  playStageChange(): void {
    this.playTone(660, 120, 'triangle', 0.1);
    setTimeout(() => this.playTone(880, 180, 'triangle', 0.11), 130);
    this.vibrate([80, 60, 120]);
  }

  playCompleteChime(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 220, 'triangle', 0.1), idx * 110);
    });
    this.vibrate([120, 80, 120, 80, 220]);
  }

  announceStep(step: WorkoutStep, modality: WorkoutModality): void {
    if (step.kind === 'warmup') {
      this.speak(
        modality === 'esteira'
          ? 'Aquecimento. Cinco minutos de caminhada leve.'
          : 'Aquecimento. Cinco minutos de giro leve.'
      );
      return;
    }

    if (step.kind === 'effort') {
      if (step.isOpen) {
        this.speak(
          modality === 'esteira' ? 'Correr cinco quilômetros sem parar.' : 'Iniciar desafio contínuo.'
        );
      } else {
        this.speak(modality === 'esteira' ? 'Hora de correr!' : 'Pedalar forte!');
      }
      return;
    }

    this.speak(modality === 'esteira' ? 'Hora de caminhar!' : 'Pedalar leve!');
  }

  announceComplete(): void {
    this.speak('Treino concluído! Parabéns!');
  }

  speak(text: string): void {
    if (!this.storage.voiceEnabled() || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignora falhas de síntese em ambientes sem suporte
    }
  }

  cancelSpeech(): void {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // noop
    }
  }

  private playTone(
    freq: number,
    durationMs: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.storage.soundEnabled()) {
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.audioCtx.currentTime + durationMs / 1000);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + durationMs / 1000);
    } catch {
      // Ignora caso o áudio ainda aguarde interação do usuário
    }
  }

  private vibrate(pattern: number[]): void {
    try {
      if ('vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      // noop
    }
  }
}
