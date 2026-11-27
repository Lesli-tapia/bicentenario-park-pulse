import { flushSync } from "react-dom";
import type { CrowdSnapshot } from "@/lib/crowd";
import { linkedEvent } from "./access-link";
import { AudioController, routeFiles } from "./audio";
import { config } from "./config";
import { getEvent, routeInstructions, type ParkEvent } from "./events";
import { routeProgress } from "./route";
import { phaseAt, routeDuration, type Phase } from "./timeline";

export const PAGES = [
  "evento",
  "transporte",
  "ruta",
  "verificado",
  "llegada",
  "valoracion",
  "etiquetas",
  "gracias",
  "recomendaciones",
] as const;
export type Page = (typeof PAGES)[number];

export const RECOMMEND_TAGS = ["ENTRETENIDO", "PARA COMPARTIR", "DIVERTIDO", "AMIGABLE"];
export const DEMO_STEPS = ["Llegada", "Visita", "Salida", "Valoración", "Reiniciar"];

export type Action =
  | "walk"
  | "ride"
  | "home"
  | "yes"
  | "no"
  | "skip-rating"
  | "tags"
  | "skip-tags"
  | "more"
  | "finish"
  | "voice";

interface Review {
  visit: string;
  event: string;
  rating: number;
  recommend: boolean;
  tags: string[];
  at: string;
}
interface Visit {
  event: string;
  origin: string;
  at: string;
}
interface TransportRequest {
  id: string;
  origin: string;
  event: string;
  at: string;
  session: string;
  demo: true;
}
interface VisitState {
  session: string;
  rating: number;
  tags: string[];
  phase: Phase | "selected" | "completed";
  completed: boolean;
  version: 2;
  event?: string | undefined;
  origin?: string | undefined;
  lastLocation?: string | undefined;
  visits?: Record<string, Visit> | undefined;
  active?: boolean | undefined;
  finished?: boolean | undefined;
  kind?: "walk" | "ride" | undefined;
  started?: number | null | undefined;
  durations?: number[] | undefined;
  request?: TransportRequest | null | undefined;
  review?: Review | null | undefined;
}

// The visit is anonymous and stays on the visitor's device.
const VISIT_KEY = "bicentenario-visit";
const VISITS_KEY = "bicentenario-visits";
const REVIEWS_KEY = "bicentenario-reviews";

const PHASE_PAGES: Record<Phase, Page> = {
  walking: "ruta",
  waiting: "transporte",
  verified: "verificado",
  arrived: "llegada",
  rating: "valoracion",
};

const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  Date.now().toString(36) + Math.random().toString(36).slice(2);

const fresh = (): VisitState => ({
  session: uid(),
  rating: 0,
  tags: [],
  phase: "selected",
  completed: false,
  version: 2,
});

function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

const fallbackDurations = () => Array<number>(5).fill(config.routeFallback);

/**
 * Drives the visitor flow: which screen is showing, the timed journey, audio and crowd level.
 * Framework-free; the React screens subscribe to it and call its actions.
 */
export class VisitEngine {
  state: VisitState;
  event: ParkEvent;
  instructions: string[];
  readonly audio: AudioController;
  readonly demo: boolean;
  screen: Page | "" = "";
  error = "";
  audioText = "";
  finishedText = "";
  showInstructions = false;
  lastCrowd: CrowdSnapshot | null = null;
  crowdFailed = false;

  private durations = fallbackDurations();
  private festivalDurations = fallbackDurations();
  private metadata: Promise<number[]>;
  private listeners = new Set<() => void>();
  private version = 0;
  private frame = 0;
  private crowdTimer: ReturnType<typeof setTimeout> | undefined;
  private destroyed = false;
  private transitioning = false;

  constructor() {
    const stored = readJson<VisitState>(VISIT_KEY);
    this.state = stored && stored.version === 2 ? stored : fresh();
    // An access QR link (?evento=<id>#evento) always opens that event's description,
    // whatever was visited before. Reviews are stored separately and are kept.
    const linked = linkedEvent(location.search, location.hash);
    if (linked) {
      if (this.state.event !== linked || this.state.active)
        this.state = {
          ...fresh(),
          event: linked,
          origin: this.state.lastLocation || "information",
          lastLocation: this.state.lastLocation,
          visits: this.state.visits ?? {},
        };
      // Drop the parameter so a reload keeps whatever the visitor chooses next.
      const url = new URL(location.href);
      url.searchParams.delete("evento");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }
    this.event = getEvent(this.state.event);
    this.state.event = this.event.id;
    this.state.visits = {
      ...(readJson<Record<string, Visit>>(VISITS_KEY) ?? {}),
      ...this.state.visits,
    };
    this.instructions = routeInstructions(this.origin, this.event);
    this.audio = new AudioController(() => this.notify());
    this.demo = new URLSearchParams(location.search).get("demo") === "1";

    this.metadata = this.audio.measure(routeFiles, config.routeFallback).then((values) => {
      this.festivalDurations = values;
      if (this.event.audio.available) this.durations = values;
      return values;
    });

    window.addEventListener("hashchange", this.onHashChange);
    document.addEventListener("visibilitychange", this.onVisibility);

    // Resume a journey that was running when the page was closed.
    if (this.state.active && !this.state.completed) {
      const next = phaseAt(
        this.state.kind,
        Date.now() - (this.state.started ?? 0),
        routeDuration(this.state.durations ?? this.durations, config.routeGap),
        config,
      );
      this.state.phase = next;
      if (next === "rating") this.state.active = false;
      if (this.page() !== PHASE_PAGES[next]) location.replace("#" + PHASE_PAGES[next]);
    }
    this.syncAudioSources();
    this.save();
    this.render(true);
    void this.pollCrowd();
    this.tick();
  }

  // --- subscription -------------------------------------------------------
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getVersion = () => this.version;
  private notify() {
    this.version++;
    this.listeners.forEach((listener) => listener());
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.frame);
    clearTimeout(this.crowdTimer);
    window.removeEventListener("hashchange", this.onHashChange);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.listeners.clear();
    this.audio.stop();
  }

  // --- derived values -----------------------------------------------------
  get origin() {
    return this.state.origin || "information";
  }

  page(): string {
    return location.hash.slice(1) || "evento";
  }

  private reviews(): Record<string, Review> {
    return readJson<Record<string, Review>>(REVIEWS_KEY) ?? {};
  }

  /** Local rating: the event's starting score averaged with reviews left on this device. */
  average(): number {
    const rows = Object.values(this.reviews()).filter(
      (r) => (r.event || "festival-flores") === this.event.id,
    );
    return (
      (this.event.initialRating + rows.reduce((sum, r) => sum + r.rating, 0)) / (rows.length + 1)
    );
  }

  crowdText(): string {
    if (this.event.crowdSource !== "api")
      return "Afluencia " + this.event.crowd + " · datos simulados";
    const crowd = this.lastCrowd;
    if (crowd) {
      if (!crowd.level) return "Afluencia no disponible";
      return `Afluencia ${crowd.level} · ${crowd.source === "simulation" ? "datos simulados" : "detector"}${crowd.stale ? " · dato sin actualizar" : ""}`;
    }
    return this.crowdFailed ? "Afluencia no disponible · reconectando" : "Consultando afluencia…";
  }

  // --- persistence and navigation ----------------------------------------
  private save() {
    try {
      localStorage.setItem(VISIT_KEY, JSON.stringify(this.state));
      if (this.state.visits)
        localStorage.setItem(
          VISITS_KEY,
          JSON.stringify({
            ...(readJson<Record<string, Visit>>(VISITS_KEY) ?? {}),
            ...this.state.visits,
          }),
        );
      if (this.state.review) {
        const all = this.reviews();
        all[this.state.session] = this.state.review;
        localStorage.setItem(REVIEWS_KEY, JSON.stringify(all));
      }
    } catch {
      // Storage can be unavailable (private mode); the visit still works in memory.
    }
  }

  private go(page: Page) {
    if (this.page() === page) this.render();
    else location.hash = page;
  }

  private render(immediate = false) {
    const page = this.page();
    if (!(PAGES as readonly string[]).includes(page)) {
      this.go("evento");
      return;
    }
    const apply = () => {
      if (this.destroyed) return;
      if (this.screen !== page) {
        this.audio.stop();
        this.screen = page as Page;
      }
      this.error = "";
      this.audioText = "";
      this.finishedText = "";
      this.showInstructions = false;
      this.notify();
      window.scrollTo(0, 0);
    };
    const canTransition =
      !immediate &&
      this.screen !== "" &&
      this.screen !== page &&
      !this.transitioning &&
      "startViewTransition" in document;
    if (!canTransition) {
      apply();
      return;
    }
    this.transitioning = true;
    document
      .startViewTransition(() => {
        flushSync(apply);
      })
      .finished.catch(() => undefined)
      .finally(() => {
        this.transitioning = false;
      });
  }

  private onHashChange = () => {
    const expected = PHASE_PAGES[this.state.phase as Phase];
    if (this.state.active && expected !== this.page()) this.cancelJourney();
    this.render();
  };

  private onVisibility = () => {
    if (!document.hidden) this.step();
  };

  // --- journey ------------------------------------------------------------
  private syncAudioSources() {
    this.audio.files =
      this.event.audio.available && this.origin === "information" ? this.event.audio.route : [];
    this.audio.texts = this.instructions;
  }

  private cancelJourney() {
    this.state.active = false;
    this.state.request = null;
    this.state.started = null;
    this.state.phase = "selected";
    this.audio.stop();
    this.save();
  }

  selectEvent(id: string) {
    this.cancelJourney();
    this.state = {
      ...fresh(),
      event: id,
      origin: this.state.lastLocation || "information",
      lastLocation: this.state.lastLocation,
      visits: this.state.visits ?? {},
    };
    this.event = getEvent(id);
    this.instructions = routeInstructions(this.origin, this.event);
    this.durations = this.event.audio.available ? [...this.festivalDurations] : fallbackDurations();
    this.syncAudioSources();
    this.save();
    this.go("evento");
  }

  private start(kind: "walk" | "ride") {
    if (this.state.active) return;
    this.cancelJourney();
    const recorded = this.event.audio.available && this.origin === "information";
    this.state.kind = kind;
    this.state.completed = false;
    this.state.active = true;
    this.state.finished = false;
    this.state.rating = 0;
    this.state.tags = [];
    this.state.review = null;
    this.state.session = uid();
    this.state.durations = [...(recorded ? this.durations : fallbackDurations())];
    this.state.started = Date.now();
    this.state.phase = kind === "walk" ? "walking" : "waiting";
    if (kind === "ride")
      this.state.request = {
        id: uid(),
        origin: this.origin,
        event: this.event.id,
        at: new Date().toISOString(),
        session: this.state.session,
        demo: true,
      };
    this.save();
    this.go(kind === "walk" ? "ruta" : "transporte");
    if (kind === "walk" && recorded)
      void this.metadata.then((values) => {
        if (
          this.state.active &&
          this.state.kind === "walk" &&
          Date.now() - (this.state.started ?? 0) < 1000
        ) {
          this.state.durations = values;
          this.save();
        }
      });
  }

  private travelTime() {
    return this.state.kind === "walk"
      ? routeDuration(this.state.durations ?? this.durations, config.routeGap) + config.afterRoute
      : config.wait + config.verified;
  }

  private step() {
    const state = this.state;
    if (this.destroyed || !state.active || state.completed) return;
    const durations = state.durations ?? this.durations;
    const elapsed = Math.max(0, Date.now() - (state.started ?? 0));
    const total = routeDuration(durations, config.routeGap);
    const next = phaseAt(state.kind, elapsed, total, config);
    const wanted = PHASE_PAGES[next];
    const page = this.page();

    if (state.kind === "walk" && page === "ruta") {
      const path = document.querySelector<SVGPathElement>("#route");
      const marker = document.querySelector("#walker");
      if (path && marker) {
        const point = path.getPointAtLength(
          routeProgress(elapsed, durations, config.routeGap) * path.getTotalLength(),
        );
        marker.setAttribute("transform", `translate(${point.x} ${point.y})`);
      }
      this.audio.syncRoute(elapsed, durations, config.routeGap);
    }
    // Let the audio that is playing finish before moving to the next screen.
    const protectedAudio =
      (page === "verificado" || page === "llegada" || page === "ruta") && this.audio.active;
    if (this.audio.lastRouteEnd && state.kind === "walk") {
      const late = this.audio.lastRouteEnd - ((state.started ?? 0) + total);
      if (late > 20) {
        state.started = (state.started ?? 0) + late;
        this.save();
        return;
      }
    }
    if (next === state.phase) return;
    if (protectedAudio && wanted !== page) {
      if (page !== "ruta") {
        const boundary =
          page === "verificado" ? this.travelTime() : this.travelTime() + config.arrival;
        state.started = Date.now() - boundary + 1;
        this.save();
      }
      return;
    }
    state.phase = next;
    if (next === "arrived" || next === "rating") {
      state.lastLocation = this.event.id;
      state.visits ??= {};
      state.visits[state.session] = {
        event: this.event.id,
        origin: this.origin,
        at: new Date().toISOString(),
      };
    }
    if (next === "rating") state.active = false;
    this.save();
    if (wanted !== page) this.go(wanted);
  }

  private tick = () => {
    if (this.destroyed) return;
    this.step();
    this.frame = requestAnimationFrame(this.tick);
  };

  // --- rating -------------------------------------------------------------
  setRating(stars: number) {
    this.state.rating = stars;
    this.save();
    this.render();
  }

  toggleTag(tag: string) {
    const tags = this.state.tags;
    this.state.tags = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag];
    this.save();
    this.render();
  }

  private confirm(recommend: boolean) {
    const state = this.state;
    if (state.completed) return;
    // A review needs between one and five stars.
    if (!state.rating) {
      this.error = "Selecciona entre una y cinco estrellas para continuar.";
      this.notify();
      return;
    }
    state.completed = true;
    state.active = false;
    state.phase = "completed";
    state.review = {
      visit: state.session,
      event: this.event.id,
      rating: state.rating,
      recommend,
      tags: [],
      at: new Date().toISOString(),
    };
    this.save();
    this.go(recommend ? "etiquetas" : "gracias");
  }

  // --- actions ------------------------------------------------------------
  act(action: Action) {
    const state = this.state;
    switch (action) {
      case "walk":
      case "ride":
        this.start(action);
        break;
      case "home":
        this.cancelJourney();
        this.go("evento");
        break;
      case "yes":
        this.confirm(true);
        break;
      case "no":
        this.confirm(false);
        break;
      case "skip-rating":
        state.completed = true;
        state.active = false;
        state.review = null;
        this.save();
        this.go("gracias");
        break;
      case "tags":
        if (state.review) state.review.tags = [...state.tags];
        this.save();
        this.go("gracias");
        break;
      case "skip-tags":
        this.go("gracias");
        break;
      case "more":
        this.go("recomendaciones");
        break;
      case "finish":
        state.finished = true;
        state.completed = true;
        state.active = false;
        this.save();
        this.finishedText = "Gracias por tu atención. ¡Hasta pronto!";
        this.audio.stop();
        break;
      case "voice":
        this.assistance();
        break;
    }
  }

  /** The round voice button: plays the clips for the current screen, or stops them. */
  assistance() {
    const { audio, event, state } = this;
    if (audio.active || audio.routeEnabled) {
      audio.stop();
      return;
    }
    const page = this.page();
    if (page === "ruta") {
      audio.toggleRoute();
      this.showInstructions = true;
      this.notify();
      this.step();
      return;
    }
    const thanked = Boolean(state.review) && !state.finished;
    const mapping: Partial<Record<string, [string[], string]>> = {
      evento: [
        [event.audio.description, "opciones-movilidad"],
        event.description + " Escoge caminar al lugar o solicitar transporte.",
      ],
      transporte: [["transporte-solicitado"], "Muestra este QR cuando llegue tu transporte."],
      verificado: [
        ["transporte-verificado"],
        "Tu transporte ha sido verificado con éxito. Todo está listo para continuar hacia tu destino.",
      ],
      llegada: [[event.audio.arrival], "Has llegado a tu destino. Disfruta de " + event.name + "."],
      valoracion: [
        ["valoracion-evento"],
        "Gracias por participar. Selecciona de una a cinco estrellas. ¿Recomiendas este evento?",
      ],
      etiquetas: [
        ["etiquetas-recomendacion"],
        "Elige las opciones que más te gusten. Entretenido. Para compartir. Divertido. Amigable.",
      ],
      gracias: [
        [thanked ? "agradecimiento" : "despedida"],
        thanked ? "Tu opinión nos ayudará a mejorar." : "Gracias por tu atención.",
      ],
      recomendaciones: [
        ["recomendaciones"],
        "Creemos que otros lugares del parque podrían interesarte.",
      ],
    };
    const [files, text] = mapping[page] ?? [[], ""];
    this.audioText = text;
    void audio.play(
      event.audio.available
        ? files
        : files.filter((f) => !f.startsWith("descripcion-") && !f.startsWith("llegada-")),
      text,
      config.audioGap,
    );
    if (!event.audio.available && (page === "evento" || page === "llegada")) {
      audio.stop();
      audio.speak(text);
    }
  }

  /** Exhibitor shortcuts shown only with ?demo=1. */
  demoStep(n: number) {
    this.cancelJourney();
    if (n === 4) {
      this.state = fresh();
      this.event = getEvent();
      this.state.event = this.event.id;
      this.instructions = routeInstructions("information", this.event);
      this.syncAudioSources();
      this.save();
      this.go("evento");
      return;
    }
    const state = this.state;
    state.kind ||= "walk";
    state.durations ||= [...this.durations];
    state.active = true;
    state.completed = false;
    state.phase = n === 3 ? "rating" : "arrived";
    state.started =
      Date.now() -
      this.travelTime() -
      (n === 2 ? config.arrival - 1500 : n === 3 ? config.arrival : 0);
    if (n === 3) state.active = false;
    this.save();
    this.go(n === 3 ? "valoracion" : "llegada");
  }

  // --- crowd level --------------------------------------------------------
  private pollCrowd = async () => {
    try {
      const response = await fetch(config.api, {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error("crowd unavailable");
      this.lastCrowd = (await response.json()) as CrowdSnapshot;
      this.crowdFailed = false;
    } catch {
      if (this.lastCrowd) this.lastCrowd.stale = true;
      else this.crowdFailed = true;
    } finally {
      if (!this.destroyed) {
        if (this.screen === "evento") this.notify();
        this.crowdTimer = setTimeout(() => void this.pollCrowd(), 2000);
      }
    }
  };
}
