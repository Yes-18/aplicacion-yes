export type TipoSonido = 'chime_floral' | 'cristal_bell' | 'arpegio_magico' | 'gota_agua' | 'marimba';

class SoundFX {
  private clickAudio: HTMLAudioElement | null = null;
  private setAudio: HTMLAudioElement | null = null;
  private restAudio: HTMLAudioElement | null = null;

  private initAudios() {
    if (typeof window !== 'undefined') {
      if (!this.clickAudio) this.clickAudio = new Audio('/sounds/click.mp3');
      if (!this.setAudio) this.setAudio = new Audio('/sounds/set-finished.mp3');
      if (!this.restAudio) this.restAudio = new Audio('/sounds/rest-finished.mp3');
    }
  }

  playClick() {
    this.initAudios();
    if (this.clickAudio) { this.clickAudio.currentTime = 0; this.clickAudio.play().catch(() => {}); }
  }

  playSetFinished() {
    this.initAudios();
    if (this.setAudio) { this.setAudio.currentTime = 0; this.setAudio.play().catch(() => {}); }
  }

  playRestFinished() {
    this.initAudios();
    if (this.restAudio) { this.restAudio.currentTime = 0; this.restAudio.play().catch(() => {}); }
  }

  // 🔔 Doble bip rápido para indicar el cambio de lado o pierna sin ver la pantalla
  playSwitchSide() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.15].forEach(delay => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now + delay);
      gain.gain.setValueAtTime(0.2, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.1);
    });
  }

  private ctx: AudioContext | null = null;
  private initCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
  }

  playChimeFloral() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880.00, now + 0.15);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + 0.5);
  }

  playCristalBell() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [1046.50, 1318.51, 1567.98];
    freqs.forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.04);
      gain.gain.setValueAtTime(0.15, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.6);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now + i * 0.04); osc.stop(now + i * 0.04 + 0.6);
    });
  }

  playArpegioMagico() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notas = [523.25, 659.25, 783.99, 1046.50];
    notas.forEach((nota, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(nota, now + idx * 0.06);
      gain.gain.setValueAtTime(0.18, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.45);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.06); osc.stop(now + idx * 0.06 + 0.45);
    });
  }

  playGotaAgua() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.14);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + 0.18);
  }

  playMarimba() {
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notas = [440, 554.37, 659.25];
    notas.forEach((n, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, now + i * 0.09);
      gain.gain.setValueAtTime(0.18, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.3);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now + i * 0.09); osc.stop(now + i * 0.09 + 0.3);
    });
  }

  playPorNombre(tipo: TipoSonido = 'chime_floral') {
    switch (tipo) {
      case 'cristal_bell': this.playCristalBell(); break;
      case 'arpegio_magico': this.playArpegioMagico(); break;
      case 'gota_agua': this.playGotaAgua(); break;
      case 'marimba': this.playMarimba(); break;
      default: this.playChimeFloral(); break;
    }
  }
}

export const sound = new SoundFX();

export async function solicitarPermisoNotificaciones(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  const res = await Notification.requestPermission();
  return res === 'granted';
}

export function emitirNotificacionDispositivo(titulo: string, cuerpo: string, tipoSonido: TipoSonido = 'chime_floral') {
  sound.playPorNombre(tipoSonido);
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([150, 80, 150]);
    } catch (error) {
      console.warn('No se pudo activar la vibración:', error);
    }
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(titulo, { body: cuerpo, icon: '🎯' });
  }
}