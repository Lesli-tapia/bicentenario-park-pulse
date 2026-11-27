import { audioUrl } from "./media";
import { segmentAt } from "./timeline";

export const routeFiles = [1, 2, 3, 4, 5].map((n) => `ruta-0${n}`);

const synth = () => (typeof speechSynthesis === "undefined" ? undefined : speechSynthesis);

/** Single audio controller: recorded clips first, the device's voice as a fallback. */
export class AudioController {
  generation = 0;
  active = false;
  element: HTMLAudioElement | null = null;
  routeEnabled = false;
  routeIndex = -1;
  lastRouteEnd: number | null = null;
  files: string[] | undefined;
  texts: string[] | undefined;

  constructor(private onChange?: () => void) {}

  stop() {
    this.generation++;
    this.routeEnabled = false;
    this.routeIndex = -1;
    this.lastRouteEnd = null;
    if (this.element) {
      this.element.pause();
      this.element.removeAttribute("src");
      this.element = null;
    }
    synth()?.cancel();
    this.active = false;
    this.onChange?.();
  }

  measure(files: string[], fallback: number): Promise<number[]> {
    return Promise.all(
      files.map(
        (file) =>
          new Promise<number>((resolve) => {
            const url = audioUrl(file);
            if (!url) return resolve(fallback);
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
            const timer = setTimeout(() => end(fallback), 4000);
            a.onloadedmetadata = () =>
              end(Number.isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 : fallback);
            a.onerror = () => end(fallback);
            a.preload = "metadata";
            a.src = url;
          }),
      ),
    );
  }

  async play(files: string[], text: string, gap = 400) {
    this.stop();
    const generation = this.generation;
    this.active = true;
    this.onChange?.();
    if (!files.length) {
      this.speak(text);
      return;
    }
    for (const file of files) {
      if (generation !== this.generation) return;
      const ok = await new Promise<boolean>((resolve) => {
        const url = audioUrl(file);
        if (!url) return resolve(false);
        const a = new Audio(url);
        this.element = a;
        a.onended = () => resolve(true);
        a.onerror = () => resolve(false);
        a.play().catch(() => resolve(false));
      });
      if (generation !== this.generation) return;
      if (!ok) {
        this.stop();
        this.speak(text);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, gap));
    }
    if (generation === this.generation) {
      this.active = false;
      this.element = null;
      this.onChange?.();
    }
  }

  speak(text: string) {
    const voice = synth();
    if (!voice) return;
    this.active = true;
    this.onChange?.();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "es-EC";
    u.rate = 0.85;
    u.onend = u.onerror = () => {
      this.active = false;
      this.onChange?.();
    };
    voice.speak(u);
  }

  toggleRoute() {
    if (this.routeEnabled) this.stop();
    else {
      this.stop();
      this.routeEnabled = true;
      this.active = true;
      this.onChange?.();
    }
  }

  syncRoute(elapsed: number, durations: number[], gap: number) {
    if (!this.routeEnabled) return;
    const segment = segmentAt(elapsed, durations, gap);
    if (!segment) {
      if ((!this.element || this.element.ended) && this.active) {
        this.active = false;
        this.onChange?.();
      }
      return;
    }
    if (segment.gap) {
      this.element?.pause();
      return;
    }
    if (segment.index === this.routeIndex) return;
    this.element?.pause();
    this.routeIndex = segment.index;
    const off = () => {
      this.active = false;
      this.onChange?.();
    };
    if (this.files && !this.files.length) {
      this.element = null;
      const text = this.texts?.[segment.index];
      const voice = synth();
      if (text && voice) {
        voice.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "es-EC";
        u.rate = 1;
        u.onend = () => {
          if (segment.index === 4) this.lastRouteEnd = Date.now();
        };
        voice.speak(u);
      }
      return;
    }
    const url = audioUrl((this.files ?? routeFiles)[segment.index] ?? "");
    if (!url) return off();
    const a = new Audio(url);
    this.element = a;
    a.onended = () => {
      if (segment.index === routeFiles.length - 1) {
        this.lastRouteEnd = Date.now();
        this.active = false;
        this.routeEnabled = false;
        this.onChange?.();
      }
    };
    a.onloadedmetadata = () => {
      a.currentTime = Math.min(segment.offset / 1000, Math.max(0, a.duration - 0.02));
    };
    a.onerror = off;
    a.play().catch(off);
  }
}
