// Conceptual future scenario. Coordinates are on the vertical map, 1082 × 1453.
export type Point = readonly [number, number];

export const routeNodes: Record<string, number> = {
  information: 0,
  "musica-en-vivo": 17,
  "cultura-quitena": 40,
  "memorias-quito": 61,
  "festival-flores": 80,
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

export interface ParkEvent {
  id: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
  walk: number;
  wait: number;
  crowd: string;
  crowdSource: "api" | "simulation";
  place: string;
  time: string;
  accessibility: string;
  initialRating: number;
  position: string;
  audio: EventAudio;
}

type EventData = Pick<
  ParkEvent,
  "name" | "category" | "description" | "tags" | "walk" | "wait" | "crowd" | "place" | "time"
> &
  Partial<Pick<ParkEvent, "initialRating" | "crowdSource" | "audio">>;

const make = (id: string, data: EventData): ParkEvent => ({
  accessibility: "Sin escaleras",
  crowdSource: "simulation",
  initialRating: 5,
  position: "50% 45%",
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
  category: "Evento cultural",
  description:
    "Un encuentro comunitario inspirado en las fiestas de flores del país. Reúne exhibiciones de floricultores y jardineros locales, talleres y zonas de descanso a lo largo de un recorrido por los jardines del parque.",
  initialRating: 4,
  tags: ["Tranquilo", "Fácil de recorrer"],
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

export const events: readonly [ParkEvent, ...ParkEvent[]] = [
  festival,
  make("cultura-quitena", {
    name: "Cultura Quiteña",
    category: "Evento cultural",
    description:
      "Un encuentro que celebra la identidad quiteña mediante presentaciones de danza, exposiciones artesanales y actividades que permiten descubrir y compartir las tradiciones de la ciudad.",
    tags: ["Entretenido", "Para compartir"],
    walk: 6,
    wait: 4,
    crowd: "Alta",
    place: "Plaza cultural",
    time: "11:30",
  }),
  make("musica-en-vivo", {
    name: "Música en Vivo",
    category: "Evento musical",
    description:
      "Un espacio de encuentro al aire libre donde artistas locales comparten diferentes expresiones musicales, en un ambiente que invita a descansar, disfrutar y conectar con otras personas.",
    initialRating: 4,
    tags: ["Relajante", "Entretenido"],
    walk: 5,
    wait: 3,
    crowd: "Media",
    place: "Anfiteatro",
    time: "15:00",
  }),
  make("memorias-quito", {
    name: "Memorias de Quito de Noche con Luces",
    category: "Experiencia artística y tecnológica",
    description:
      "Un recorrido nocturno que combina instalaciones luminosas y proyecciones visuales para revivir historias, recuerdos y momentos representativos de Quito, desde una perspectiva sensorial e interactiva.",
    tags: ["Novedoso", "Para compartir"],
    walk: 10,
    wait: 6,
    crowd: "Media",
    place: "Plaza de exposiciones",
    time: "18:30",
  }),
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
