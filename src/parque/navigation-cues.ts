/** Reference text supplied by the owner. Times are seconds in the original MP3.
 * Verified against Descript's timestamped transcriptions in ./transcripts/*.srt
 * and cross-checked against local PCM pauses. Memorias cue 3 spans SRT entries 3-4.
 */
export interface NavigationCue {
  at: number;
  text: string;
}
export const projectDirections: Record<string, readonly NavigationCue[]> = {
  // Owner-provided route instructions, not a verified verbatim transcript of the MP3.
  "proyecto-1": [
    {
      at: 0,
      text: "Ubícate en el punto de información de A nuestro ritmo, de espaldas a la entrada del auditorio. Da un paso hacia la derecha, continúa seis pasos hacia el frente y, finalmente, da un paso hacia la izquierda.",
    },
  ],
  "proyecto-2": [
    {
      at: 0,
      text: "Ubícate en el punto de información de A nuestro ritmo, de espaldas a la entrada del auditorio. Dirígete hacia la derecha y avanza diez pasos en línea recta.",
    },
  ],
  "proyecto-3": [
    {
      at: 0,
      text: "Ubícate en el punto de información de A nuestro ritmo, de espaldas a la entrada del auditorio. Avanza tres pasos hacia la derecha. Después, dirígete hacia el interior del auditorio y avanza ocho pasos. Finalmente, avanza tres pasos hacia la derecha.",
    },
  ],
};

export const navigationCues: Record<string, readonly NavigationCue[]> = {
  "festival-flores": [
    { at: 0.138, text: "Comienza avanzando por el sendero que tienes frente a ti." },
    { at: 4.498, text: "Continúa hasta llegar a la intersección de los caminos." },
    { at: 8.318, text: "Gira a la derecha y sigue el sendero que bordea los jardines." },
    {
      at: 13.218,
      text: "Continúa unos metros más hasta encontrar la zona de exhibiciones florales.",
    },
    { at: 18.178, text: "Estás cerca de tu destino." },
  ],
  "cultura-quitena": [
    { at: 0.158, text: "Avanza por el sendero principal." },
    { at: 2.778, text: "Al llegar a la primera intersección, gira a la izquierda." },
    { at: 6.478, text: "Continúa por el camino que conduce hacia la plaza cultural." },
    { at: 10.597, text: "Encontrarás espacios de descanso durante el recorrido." },
    { at: 14.117, text: "Sigue adelante hasta llegar a la zona de exposiciones." },
    { at: 17.498, text: "Tu destino está muy cerca." },
  ],
  "musica-en-vivo": [
    { at: 0.19, text: "Avanza por el sendero que conduce hacia el área verde del parque." },
    { at: 4.57, text: "Sigue el camino curvo hasta llegar a la zona de descanso." },
    { at: 8.25, text: "Continúa hacia la derecha, en dirección al escenario." },
    { at: 12.27, text: "Encontrarás el espacio destinado a las presentaciones musicales." },
    { at: 16.29, text: "Ya casi has llegado." },
  ],
  "memorias-quito": [
    { at: 0.118, text: "Comienza siguiendo el sendero iluminado que tienes frente a ti." },
    { at: 4.278, text: "Continúa por el camino que bordea los árboles y los faroles." },
    {
      at: 8.437,
      text: "Al llegar a la siguiente intersección, gira a la izquierda y sigue las instalaciones luminosas.",
    },
    { at: 14.857, text: "Avanza hasta encontrar la zona de proyecciones." },
    { at: 18.058, text: "Estás a pocos pasos de tu destino." },
  ],
};

/** The opening phrase is also shown during pre-roll; the final phrase stays at arrival. */
export function navigationCueIndex(id: string, seconds: number): number {
  const cues = navigationCues[id];
  if (!cues?.length) return 0;
  let index = 0;
  for (let i = 1; i < cues.length; i++) {
    if (seconds < cues[i]!.at) break;
    index = i;
  }
  return index;
}
