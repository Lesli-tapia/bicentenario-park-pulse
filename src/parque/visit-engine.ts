import { flushSync } from "react-dom";
import type { CrowdSnapshot } from "@/lib/crowd";
import { linkedEvent } from "./access-link";
import { AudioController, routeFiles } from "./audio";
import { config } from "./config";
import { getEvent, routeInstructions, type ParkEvent } from "./events";
import type { ReviewRow } from "./review-model";
import { anonymousSession, ReviewStore, type EventResults } from "./reviews";
import { routeProgress } from "./route";
import { navigationCueIndex } from "./navigation-cues";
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
  | "voice"
  | "arrive";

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
  review?: ReviewRow | null | undefined;
  reviewConfirmed?: boolean | undefined;
}

// The visit is anonymous and stays on the visitor's device.
const VISIT_KEY = "bicentenario-visit";
const VISITS_KEY = "bicentenario-visits";
const OPINIONS_REFRESH = 15000;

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
  instructionIndex = 0;
  readonly audio: AudioController;
  readonly reviews = new ReviewStore();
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
  private measuredAudio = new Map<string, Promise<number[]>>();
  private opinionsTimer: ReturnType<typeof setInterval> | undefined;
  private listeners = new Set<() => void>();
  private version = 0;
  private frame = 0;
  private crowdTimer: ReturnType<typeof setTimeout> | undefined;
  private destroyed = false;
  private transitioning = false;
  private journeyRequest = 0;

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
      if (this.event.id === "festival-flores") this.durations = values;
      return values;
    });

    window.addEventListener("hashchange", this.onHashChange);
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("storage", this.onStorage);
    window.addEventListener("online", this.onOnline);

    // Resume a journey that was running when the page was closed.
    if (this.state.active && !this.state.completed) {
      const next =
        this.event.walkOnly && this.state.phase === "walking"
          ? "walking"
          : phaseAt(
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
    void this.refreshOpinions();
    this.opinionsTimer = setInterval(() => void this.refreshOpinions(), OPINIONS_REFRESH);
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
    clearInterval(this.opinionsTimer);
    window.removeEventListener("storage", this.onStorage);
    window.removeEventListener("online", this.onOnline);
    window.removeEventListener("hashchange", this.onHashChange);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.listeners.clear();
    this.audio.stop();
  }

  // --- derived values -----------------------------------------------------
  get origin() {
    if (this.event.walkOnly) return "information";
    return this.state.origin || "information";
  }

  page(): string {
    return location.hash.slice(1) || "evento";
  }

  /** Stars, count and main labels for the current event, from everyone's opinions. */
  results(): EventResults {
    return this.reviews.results(this.event);
  }

  ratingLabel(): string {
    const r = this.results();
    if (r.rating === null) return "Sin valoraciones todavía";
    const origin = r.demo
      ? "valoración inicial ficticia"
      : r.shared
        ? "opiniones compartidas"
        : "opiniones locales";
    return `${r.rating.toFixed(1)} de 5 · ${origin}`;
  }

  /** Sends pending opinions and brings everyone's totals for the event on screen. */
  private refreshOpinions = async () => {
    if (this.destroyed || this.page() !== "evento") return;
    const id = this.event.id;
    await this.reviews.sync();
    await this.reviews.refresh(id);
    if (!this.destroyed && id === this.event.id && this.screen === "evento") this.notify();
  };

  private onStorage = () => {
    if (this.screen === "evento") this.notify();
  };

  private onOnline = () => {
    void this.reviews.sync();
  };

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
    if (this.event.walkOnly && (page === "transporte" || page === "verificado")) {
      this.cancelJourney();
      this.go("evento");
      return;
    }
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
      if (page === "evento") void this.refreshOpinions();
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
    this.audio.files = this.event.audio.available ? this.event.audio.route : [];
    this.audio.texts = this.instructions;
  }

  /** Lengths of an event's recorded route clips; the standard pace when it has none. */
  private measureEventAudio(event: ParkEvent): Promise<number[]> {
    if (!event.audio.available) return Promise.resolve(fallbackDurations());
    if (event.id === "festival-flores") return this.metadata;
    let measured = this.measuredAudio.get(event.id);
    if (!measured) {
      measured = this.audio.measure(event.audio.route, config.routeFallback);
      this.measuredAudio.set(event.id, measured);
    }
    return measured;
  }

  private cancelJourney() {
    this.instructionIndex = 0;
    this.journeyRequest++;
    this.state.active = false;
    this.state.request = null;
    this.state.started = null;
    this.state.phase = "selected";
    this.audio.stop();
    this.save();
  }

  selectEvent(id: string) {
    this.instructionIndex = 0;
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
    this.durations = id === "festival-flores" ? [...this.festivalDurations] : fallbackDurations();
    void this.measureEventAudio(this.event).then((values) => {
      if (this.event.id === id) this.durations = values;
    });
    this.syncAudioSources();
    this.save();
    this.go("evento");
  }

  private async start(kind: "walk" | "ride") {
    if (this.event.walkOnly && kind === "ride") return;
    if (this.state.active) return;
    this.cancelJourney();
    const recorded = this.event.audio.available;
    const request = this.journeyRequest;
    const selected = this.event.id;
    const session = this.state.session;
    const values =
      kind === "walk" && recorded ? await this.measureEventAudio(this.event) : fallbackDurations();
    if (
      request !== this.journeyRequest ||
      selected !== this.event.id ||
      session !== this.state.session ||
      this.destroyed ||
      this.state.active
    )
      return;
    this.durations = values;
    this.state.kind = kind;
    this.state.completed = false;
    this.state.active = true;
    this.state.finished = false;
    this.state.rating = 0;
    this.state.tags = [];
    this.state.review = null;
    this.state.reviewConfirmed = false;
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
      void this.measureEventAudio(this.event).then((values) => {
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
    let elapsed = Math.max(0, Date.now() - (state.started ?? 0));
    const total = routeDuration(durations, config.routeGap);
    if (state.kind === "walk") {
      const mediaElapsed = this.audio.routeElapsed(total);
      if (mediaElapsed !== null) {
        elapsed = mediaElapsed;
        state.started = Date.now() - elapsed;
      }
    }
    const next = phaseAt(state.kind, elapsed, total, config);
    const wanted = PHASE_PAGES[next];
    const page = this.page();

    if (state.kind === "walk" && page === "ruta") {
      const seconds =
        this.audio.routeEnabled && this.audio.element
          ? this.audio.element.currentTime
          : elapsed / 1000;
      const index = navigationCueIndex(this.event.id, seconds);
      if (index !== this.instructionIndex) {
        this.instructionIndex = index;
        this.notify();
      }
      const path = document.querySelector<SVGPathElement>("#route");
      const marker = document.querySelector("#walker");
      if (this.event.walkOnly) {
        const recording = this.audio.element;
        const percent =
          recording && Number.isFinite(recording.duration) && recording.duration > 0
            ? Math.min(100, (recording.currentTime / recording.duration) * 100)
            : 0;
        const indicator = document.querySelector(".navigation-progress");
        indicator?.setAttribute("aria-valuenow", String(Math.round(percent)));
        const segment = indicator?.querySelector<HTMLElement>(".navigation-progress-segment");
        if (segment)
          segment.style.background = `linear-gradient(to right, var(--brand-turquoise) ${percent}%, var(--brand-light) ${percent}%)`;
      }
      if (path && marker) {
        const progress =
          durations.length === 1
            ? Math.min(1, elapsed / total)
            : routeProgress(elapsed, durations, config.routeGap);
        const point = path.getPointAtLength(progress * path.getTotalLength());
        marker.setAttribute("transform", `translate(${point.x} ${point.y})`);
        const remaining = path.ownerSVGElement?.querySelector(".route-remaining");
        remaining?.setAttribute("stroke-dashoffset", String(-progress));
      }
    }
    // The exhibition route is guidance, never a measurement of physical arrival.
    if (this.event.walkOnly && state.phase === "walking") return;
    // Let the audio that is playing finish before moving to the next screen.
    const protectedAudio =
      (page === "verificado" || page === "llegada" || page === "ruta") && this.audio.active;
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
      id: state.session,
      session: anonymousSession(),
      visit: state.session,
      event: this.event.id,
      rating: state.rating,
      recommend,
      tags: [],
      at: new Date().toISOString(),
    };
    // Without a recommendation there are no reasons to choose, so the opinion is final now.
    if (!recommend) this.commitReview();
    this.save();
    this.go(recommend ? "etiquetas" : "gracias");
  }

  /** Records the visit's opinion once; it cannot be changed afterwards. */
  private commitReview() {
    const state = this.state;
    if (!state.review || state.reviewConfirmed) return;
    state.review.tags = state.review.tags.filter((tag) =>
      this.event.recommendationOptions.includes(tag),
    );
    try {
      void this.reviews.store(state.review);
    } catch {
      // An opinion that does not fit the event's rules is not recorded.
    }
    state.reviewConfirmed = true;
    this.save();
  }

  // --- actions ------------------------------------------------------------
  act(action: Action) {
    const state = this.state;
    switch (action) {
      case "arrive":
        if (!this.event.walkOnly || this.page() !== "ruta" || !state.active) return;
        this.audio.stop();
        state.phase = "arrived";
        state.started = Date.now() - this.travelTime();
        state.lastLocation = this.event.id;
        state.visits ??= {};
        state.visits[state.session] = {
          event: this.event.id,
          origin: this.origin,
          at: new Date().toISOString(),
        };
        this.save();
        this.go("llegada");
        break;
      case "walk":
      case "ride":
        void this.start(action);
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
        if (state.review) state.review.tags = [...new Set(state.tags)];
        this.commitReview();
        this.save();
        this.go("gracias");
        break;
      case "skip-tags":
        if (state.review) state.review.tags = [];
        state.tags = [];
        this.commitReview();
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
    const page = this.page();
    if (page === "ruta") {
      if (!audio.routeEnabled || (event.walkOnly && audio.element?.ended)) {
        if (event.walkOnly) audio.stop();
        this.instructionIndex = 0;
        state.started = Date.now();
        state.phase = "walking";
        this.save();
      }
      audio.toggleRoute();
      this.showInstructions = true;
      this.notify();
      this.step();
      return;
    }
    if (audio.active) {
      audio.stop();
      return;
    }
    const thanked = Boolean(state.review) && !state.finished;
    const mapping: Partial<Record<string, [string[], string]>> = {
      evento: [
        event.walkOnly
          ? [event.audio.description]
          : event.audio.available
            ? [event.audio.description, "opciones-movilidad"]
            : ["opciones-movilidad"],
        event.description +
          (event.walkOnly ? "" : " Escoge caminar al lugar o solicitar transporte."),
      ],
      transporte: [["transporte-solicitado"], "Muestra este QR cuando llegue tu transporte."],
      verificado: [
        ["transporte-verificado"],
        "Tu transporte ha sido verificado con éxito. Todo está listo para continuar hacia tu destino.",
      ],
      llegada: [
        event.audio.available && event.audio.arrival ? [event.audio.arrival] : [],
        "Has llegado a tu destino. Disfruta de esta experiencia",
      ],
      valoracion: [
        ["valoracion-evento"],
        "Gracias por participar. Selecciona de una a cinco estrellas. ¿Recomiendas este evento?",
      ],
      etiquetas: [
        ["etiquetas-recomendacion"],
        "Elige las opciones que más te gusten. " + event.recommendationOptions.join(". "),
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
    void audio.play(
      event.audio.available
        ? files
        : files.filter((f) => !f.startsWith("descripcion-") && !f.startsWith("llegada-")),
      text,
      config.audioGap,
    );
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
