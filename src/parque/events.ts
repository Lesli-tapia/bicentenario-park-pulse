// Conceptual future scenario. Coordinates are on the vertical map, 1082 × 1453.
export type Point = readonly [number, number];

export const routeNodes: Record<string, number> = {
  information: 0,
  "musica-en-vivo": 17,
  "cultura-quitena": 40,
  "memorias-quito": 61,
  "festival-flores": 80,
  "proyecto-1": 28,
  "proyecto-2": 49,
  "proyecto-3": 70,
};

export const routeGeometry = {
  start: [431, 1290] as Point,
  junction: [470, 715] as Point,
  end: [902, 330] as Point,
  trunkControls: [
    [470, 1060],
    [489, 870],
  ] as readonly [Point, Point],
  branchControls: [
    [650, 714],
    [798, 658],
  ] as readonly [Point, Point],
};

export interface EventAudio {
  description: string;
  arrival: string;
  route: string[];
  available: boolean;
}

export type Category = "Cultural" | "Social" | "Musical";

export interface ParkEvent {
  id: string;
  name: string;
  category: Category;
  description: string;
  tags: string[];
  walk: number;
  wait: number;
  crowd: string;
  crowdSource: "api" | "simulation";
  place: string;
  time: string;
  accessibility: string;
  /** Starting score shown until visitors rate the event; null when it has none. */
  initialRating: number | null;
  position: string;
  audio: EventAudio;
  /** The reasons a visitor can pick when recommending this event. */
  recommendationOptions: string[];
  /** Information and route still to be confirmed. */
  provisional: boolean;
}

type EventData = Pick<
  ParkEvent,
  | "name"
  | "category"
  | "description"
  | "tags"
  | "walk"
  | "wait"
  | "crowd"
  | "place"
  | "time"
  | "recommendationOptions"
> &
  Partial<
    Pick<ParkEvent, "initialRating" | "crowdSource" | "audio" | "accessibility" | "provisional">
  >;

const make = (id: string, data: EventData): ParkEvent => ({
  accessibility: "Sin escaleras",
  crowdSource: "simulation",
  initialRating: 5,
  position: "50% 45%",
  provisional: false,
  id,
  audio: {
    description: "descripcion-" + id,
    arrival: "llegada-" + id,
    route: [1, 2, 3, 4, 5].map((n) => id + "-ruta-0" + n),
    available: false,
  },
  ...data,
});

const festival = make("festival-flores", {
  name: "Festival de las Flores e Interculturalidad",
  category: "Cultural",
  description:
    "Un encuentro comunitario inspirado en las fiestas de flores del país. Reúne exhibiciones de floricultores y jardineros locales, talleres y zonas de descanso a lo largo de un recorrido por los jardines del parque.",
  initialRating: 4,
  tags: ["Tranquilo", "Fácil de recorrer"],
    recommendationOptions: ["Tranquilo", "Fácil de recorrer", "Entretenido", "Para compartir", "Agradable", "Acogedor"],
  walk: 8,
  wait: 5,
  crowd: "Media",
  crowdSource: "api",
  place: "Jardín central",
  time: "10:00",
  // Only this event has recorded audio; the others are read aloud by the device.
  audio: {
    description: "descripcion-festival",
    arrival: "llegada-destino",
    route: [1, 2, 3, 4, 5].map((n) => "ruta-0" + n),
    available: true,
  },
});

const projectOptions = [
  "Innovador",
  "Útil",
  "Interesante",
  "Informativo",
  "Fácil de comprender",
  "Inspirador",
];

// Exhibition projects: place, schedule and route are still provisional.
const projects = [
  {
    id: "proyecto-1",
    name: "Proyecto 1",
    description:
      "Una propuesta que invita a explorar nuevas posibilidades para los espacios públicos del año 2050, mediante una experiencia que promueve la reflexión sobre el futuro de nuestras ciudades.",
    tags: ["Innovador", "Interesante"],
    walk: 5,
    wait: 3,
    crowd: "Media",
  },
  {
    id: "proyecto-2",
    name: "Proyecto 2",
    description:
      "Una experiencia que permite conocer nuevas perspectivas sobre la transformación de los espacios urbanos y su relación con las necesidades de las personas en el futuro.",
    tags: ["Útil", "Informativo"],
    walk: 7,
    wait: 4,
    crowd: "Baja",
  },
  {
    id: "proyecto-3",
    name: "Proyecto 3",
    description:
      "Una propuesta que invita a reflexionar sobre las oportunidades del diseño para construir espacios públicos más habitables y responder a los desafíos urbanos hacia el año 2050.",
    tags: ["Inspirador", "Innovador"],
    walk: 6,
    wait: 4,
    crowd: "Media",
  },
];

export const events: readonly [ParkEvent, ...ParkEvent[]] = [
  festival,
  make("cultura-quitena", {
    name: "Cultura Quiteña",
    category: "Cultural",
    description:
      "Un encuentro que celebra la identidad quiteña mediante presentaciones de danza, exposiciones artesanales y actividades que permiten descubrir y compartir las tradiciones de la ciudad.",
    tags: ["Entretenido", "Para compartir"],
    recommendationOptions: ["Cultural", "Interesante", "Educativo", "Entretenido", "Enriquecedor", "Para compartir"],
    walk: 6,
    wait: 4,
    crowd: "Alta",
    place: "Plaza cultural",
    time: "11:30",
  }),
  make("musica-en-vivo", {
    name: "Música en Vivo",
    category: "Musical",
    description:
      "Un espacio de encuentro al aire libre donde artistas locales comparten diferentes expresiones musicales, en un ambiente que invita a descansar, disfrutar y conectar con otras personas.",
    initialRating: 4,
    tags: ["Relajante", "Entretenido"],
    recommendationOptions: ["Relajante", "Divertido", "Entretenido", "Para compartir", "Acogedor", "Agradable"],
    walk: 5,
    wait: 3,
    crowd: "Media",
    place: "Anfiteatro",
    time: "15:00",
  }),
  make("memorias-quito", {
    name: "Memorias de Quito",
    category: "Cultural",
    description:
      "Un recorrido nocturno que combina instalaciones luminosas y proyecciones visuales para revivir historias, recuerdos y momentos representativos de Quito, desde una perspectiva sensorial e interactiva.",
    tags: ["Innovador", "Para compartir"],
    recommendationOptions: ["Innovador", "Emotivo", "Sorprendente", "Interesante", "Inspirador", "Para compartir"],
    walk: 10,
    wait: 6,
    crowd: "Media",
    place: "Plaza de exposiciones",
    time: "18:30",
  }),
  ...projects.map((data) =>
    make(data.id, {
      ...data,
      category: "Social",
      recommendationOptions: [...projectOptions],
      provisional: true,
      initialRating: null,
      place: "Zona de proyectos " + data.id.slice(-1),
      time: "Horario por confirmar",
      accessibility: "Accesibilidad por confirmar",
    }),
  ),
];

export const getEvent = (id?: string | null): ParkEvent =>
  events.find((e) => e.id === id) ?? events[0];

export function routeInstructions(origin: string, event: ParkEvent): string[] {
  return [
    "Inicia en " +
      (origin === "information" ? "el punto de información" : getEvent(origin).place) +
      ". Sigue la línea del mapa.",
    "Continúa por el sendero blanco señalado.",
    "Sigue la trayectoria indicada en el cruce del mapa.",
    "Continúa hasta el marcador de destino: " + event.place + ".",
    "Has llegado a " + event.name + ".",
  ];
}
