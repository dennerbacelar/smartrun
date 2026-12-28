import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class WakeLockService {
  private sentinel: WakeLockSentinel | null = null;
  private active = false;

  private readonly handleVisibilityChange = (): void => {
    if (document.visibilityState === 'visible' && this.active) {
      void this.acquire();
    }
  };

  async request(): Promise<void> {
    this.active = true;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    await this.acquire();
  }

  async release(): Promise<void> {
    this.active = false;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    if (this.sentinel) {
      try {
        await this.sentinel.release();
      } catch {
        // noop
      }
      this.sentinel = null;
    }
  }

  private async acquire(): Promise<void> {
    try {
      if ('wakeLock' in navigator) {
        this.sentinel = await navigator.wakeLock.request('screen');
      }
    } catch {
      // Navegador sem suporte ou bateria em modo extremo de economia
    }
  }
}
