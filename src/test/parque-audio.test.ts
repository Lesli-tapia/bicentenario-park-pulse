import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioController } from "@/parque/audio";

class RecordedAudio {
  src: string;
  currentTime = 0;
  duration = 20;
  paused = true;
  ended = false;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(src = "") {
    this.src = src;
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
  removeAttribute() {
    this.src = "";
  }
  load() {}
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("recorded navigation clock", () => {
  it("uses media time, freezes on pause, resumes and waits from the actual audio end", async () => {
    vi.stubGlobal("Audio", RecordedAudio);
    let now = 1000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    const player = new AudioController();
    player.files = ["ruta-cultura-quitena"];
    player.toggleRoute();
    const audio = player.element!;
    expect(audio.src).toContain("/parque/audio/ruta-cultura-quitena.mp3");
    audio.currentTime = 8;
    expect(player.routeElapsed(20000)).toBe(8000);
    player.toggleRoute();
    expect(audio.paused).toBe(true);
    now += 5000;
    expect(player.routeElapsed(20000)).toBe(8000);
    player.toggleRoute();
    await Promise.resolve();
    expect(audio.paused).toBe(false);
    Object.assign(audio, { currentTime: 20, ended: true });
    audio.onended?.(new Event("ended"));
    expect(player.routeElapsed(20000)).toBe(20000);
    now += 3000;
    expect(player.routeElapsed(20000)).toBe(23000);
    player.stop();
    expect(player.routeElapsed(20000)).toBeNull();
    expect(audio.paused).toBe(true);
  });

  it("does not substitute synthetic speech when a recording is absent", async () => {
    const speak = vi.fn();
    vi.stubGlobal("speechSynthesis", { speak });
    const player = new AudioController();
    await player.play([], "No recording");
    expect(player.active).toBe(false);
    expect(speak).not.toHaveBeenCalled();
  });
});
