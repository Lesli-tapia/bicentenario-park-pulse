import { audioUrl } from "./media-runtime";

export const routeFiles = ["ruta-festival-flores"];

/** One player for all screens; only the original recorded files are used. */
export class AudioController {
  generation = 0;
  active = false;
  element: HTMLAudioElement | null = null;
  routeEnabled = false;
  routeIndex = -1;
  lastRouteEnd: number | null = null;
  files: string[] | undefined;
  texts: string[] | undefined;
  error = "";
  constructor(private onChange?: () => void) {}

  stop() {
    this.generation++;
    this.routeEnabled = false;
    this.routeIndex = -1;
    this.lastRouteEnd = null;
    if (this.element) {
      this.element.pause();
      this.element.removeAttribute("src");
      this.element.load();
      this.element = null;
    }
    this.active = false;
    this.onChange?.();
  }

  measure(files: string[], fallback: number): Promise<number[]> {
    return Promise.all(
      files.map(
        (file) =>
          new Promise<number>((resolve) => {
            const a = new Audio();
            let done = false;
            const end = (value: number) => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              a.removeAttribute("src");
              a.load();
              resolve(value);
            };
            const timer = setTimeout(() => end(fallback), 15000);
            a.onloadedmetadata = () =>
              end(Number.isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 : fallback);
            a.onerror = () => end(fallback);
            a.preload = "metadata";
            a.src = audioUrl(file);
          }),
      ),
    );
  }

  async play(files: string[], _text: string, gap = 400) {
    this.stop();
    const generation = this.generation;
    this.error = "";
    for (let i = 0; i < files.length; i++) {
      if (generation !== this.generation) return;
      this.active = true;
      this.onChange?.();
      const ok = await new Promise<boolean>((resolve) => {
        const a = new Audio(audioUrl(files[i]!));
        this.element = a;
        a.onended = () => resolve(true);
        a.onerror = () => resolve(false);
        a.play().catch(() => resolve(false));
      });
      if (generation !== this.generation) return;
      if (!ok) {
        this.error = "No se pudo reproducir el audio.";
        break;
      }
      if (i < files.length - 1) await new Promise((resolve) => setTimeout(resolve, gap));
    }
    if (generation === this.generation) {
      this.active = false;
      this.element = null;
      this.onChange?.();
    }
  }

  toggleRoute() {
    if (this.routeEnabled && this.element) {
      if (this.element.paused) {
        void this.element
          .play()
          .then(() => {
            this.active = true;
            this.onChange?.();
          })
          .catch(() => this.failRoute());
      } else {
        this.element.pause();
        this.active = false;
        this.onChange?.();
      }
      return;
    }
    this.stop();
    const file = this.files?.[0];
    if (!file) return;
    this.routeEnabled = true;
    this.active = true;
    const a = new Audio(audioUrl(file));
    this.element = a;
    a.onended = () => {
      this.lastRouteEnd = Date.now();
      this.active = false;
      this.onChange?.();
    };
    a.onerror = () => this.failRoute();
    void a.play().catch(() => this.failRoute());
    this.onChange?.();
  }

  private failRoute() {
    this.error = "No se pudo reproducir el audio. El recorrido contin�a sin sonido.";
    this.routeEnabled = false;
    this.active = false;
    this.onChange?.();
  }

  /** Media time freezes during pause/buffering and reaches the exact end on ended. */
  routeElapsed(total: number): number | null {
    if (!this.routeEnabled || !this.element) return null;
    const a = this.element;
    if (a.ended) return total + Math.max(0, Date.now() - (this.lastRouteEnd ?? Date.now()));
    return Number.isFinite(a.duration) && a.duration > 0 ? (a.currentTime / a.duration) * total : 0;
  }
}
