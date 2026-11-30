// Generated list of uploaded media. Every image, map, audio clip and font is read through this file.
import type { Category } from "./events";
import events_cultura_quitena from "@/assets/parque/events/cultura-quitena.webp.asset.json";
import events_festival_flores from "@/assets/parque/events/festival-flores.webp.asset.json";
import events_memorias_quito from "@/assets/parque/events/memorias-quito.webp.asset.json";
import events_musica_en_vivo from "@/assets/parque/events/musica-en-vivo.webp.asset.json";
import audio_agradecimiento from "@/assets/parque/audio/agradecimiento.mp3.asset.json";
import audio_descripcion_festival from "@/assets/parque/audio/descripcion-festival.mp3.asset.json";
import audio_despedida from "@/assets/parque/audio/despedida.mp3.asset.json";
import audio_etiquetas_recomendacion from "@/assets/parque/audio/etiquetas-recomendacion.mp3.asset.json";
import audio_llegada_destino from "@/assets/parque/audio/llegada-destino.mp3.asset.json";
import audio_opciones_movilidad from "@/assets/parque/audio/opciones-movilidad.mp3.asset.json";
import audio_recomendaciones from "@/assets/parque/audio/recomendaciones.mp3.asset.json";
import audio_ruta_01 from "@/assets/parque/audio/ruta-01.mp3.asset.json";
import audio_ruta_02 from "@/assets/parque/audio/ruta-02.mp3.asset.json";
import audio_ruta_03 from "@/assets/parque/audio/ruta-03.mp3.asset.json";
import audio_ruta_04 from "@/assets/parque/audio/ruta-04.mp3.asset.json";
import audio_ruta_05 from "@/assets/parque/audio/ruta-05.mp3.asset.json";
import audio_transporte_solicitado from "@/assets/parque/audio/transporte-solicitado.mp3.asset.json";
import audio_transporte_verificado from "@/assets/parque/audio/transporte-verificado.mp3.asset.json";
import audio_valoracion_evento from "@/assets/parque/audio/valoracion-evento.mp3.asset.json";
import maps_cultura_quitena_horizontal from "@/assets/parque/maps/cultura-quitena-horizontal.svg.asset.json";
import maps_cultura_quitena_vertical from "@/assets/parque/maps/cultura-quitena-vertical.svg.asset.json";
import maps_festival_flores_horizontal from "@/assets/parque/maps/festival-flores-horizontal.svg.asset.json";
import maps_festival_flores_vertical from "@/assets/parque/maps/festival-flores-vertical.svg.asset.json";
import maps_memorias_quito_horizontal from "@/assets/parque/maps/memorias-quito-horizontal.svg.asset.json";
import maps_memorias_quito_vertical from "@/assets/parque/maps/memorias-quito-vertical.svg.asset.json";
import maps_musica_en_vivo_horizontal from "@/assets/parque/maps/musica-en-vivo-horizontal.svg.asset.json";
import maps_musica_en_vivo_vertical from "@/assets/parque/maps/musica-en-vivo-vertical.svg.asset.json";
import fonts_CocoGothic_Bold_trial from "@/assets/parque/fonts/CocoGothic-Bold_trial.ttf.asset.json";
import fonts_CocoGothic_Italic_trial from "@/assets/parque/fonts/CocoGothic-Italic_trial.ttf.asset.json";
import fonts_CocoGothic_trial from "@/assets/parque/fonts/CocoGothic_trial.ttf.asset.json";
import fonts_CreatoDisplay_Black from "@/assets/parque/fonts/CreatoDisplay-Black.otf.asset.json";
import fonts_CreatoDisplay_Bold from "@/assets/parque/fonts/CreatoDisplay-Bold.otf.asset.json";
import fonts_CreatoDisplay_Regular from "@/assets/parque/fonts/CreatoDisplay-Regular.otf.asset.json";
import fonts_CreatoDisplay_RegularItalic from "@/assets/parque/fonts/CreatoDisplay-RegularItalic.otf.asset.json";
import icons_afluencia from "@/assets/parque/icons/afluencia.svg.asset.json";
import icons_caminata from "@/assets/parque/icons/caminata.svg.asset.json";
import icons_evento_cultural from "@/assets/parque/icons/evento-cultural.svg.asset.json";
import icons_evento_musical from "@/assets/parque/icons/evento-musical.svg.asset.json";
import icons_evento_social from "@/assets/parque/icons/evento-social.svg.asset.json";
import icons_hora from "@/assets/parque/icons/hora.svg.asset.json";
import icons_llegada from "@/assets/parque/icons/llegada.svg.asset.json";
import icons_lugar from "@/assets/parque/icons/lugar.svg.asset.json";
import icons_opinion_registrada from "@/assets/parque/icons/opinion-registrada.svg.asset.json";
import icons_transporte from "@/assets/parque/icons/transporte.svg.asset.json";
import events_proyecto_placeholder from "@/assets/parque/events/proyecto-placeholder.svg.asset.json";
import logoAsset from "@/assets/parque/logo.png.asset.json";

export const logoUrl: string = logoAsset.url;

const eventImages: Record<string, string> = {
  "cultura-quitena": events_cultura_quitena.url,
  "festival-flores": events_festival_flores.url,
  "memorias-quito": events_memorias_quito.url,
  "musica-en-vivo": events_musica_en_vivo.url,
  // The projects share a provisional picture until their own photographs arrive.
  "proyecto-1": events_proyecto_placeholder.url,
  "proyecto-2": events_proyecto_placeholder.url,
  "proyecto-3": events_proyecto_placeholder.url,
};

const icons = {
  walk: icons_caminata.url,
  bus: icons_transporte.url,
  pin: icons_lugar.url,
  clock: icons_hora.url,
  person: icons_afluencia.url,
  arrival: icons_llegada.url,
  registered: icons_opinion_registrada.url,
} as const;
export type IconKind = keyof typeof icons;

const categoryIcons: Record<Category, string> = {
  Cultural: icons_evento_cultural.url,
  Social: icons_evento_social.url,
  Musical: icons_evento_musical.url,
};

const audioClips: Record<string, string> = {
  agradecimiento: audio_agradecimiento.url,
  "descripcion-festival": audio_descripcion_festival.url,
  despedida: audio_despedida.url,
  "etiquetas-recomendacion": audio_etiquetas_recomendacion.url,
  "llegada-destino": audio_llegada_destino.url,
  "opciones-movilidad": audio_opciones_movilidad.url,
  recomendaciones: audio_recomendaciones.url,
  "ruta-01": audio_ruta_01.url,
  "ruta-02": audio_ruta_02.url,
  "ruta-03": audio_ruta_03.url,
  "ruta-04": audio_ruta_04.url,
  "ruta-05": audio_ruta_05.url,
  "transporte-solicitado": audio_transporte_solicitado.url,
  "transporte-verificado": audio_transporte_verificado.url,
  "valoracion-evento": audio_valoracion_evento.url,
};

const mapImages: Record<string, string> = {
  "cultura-quitena-horizontal": maps_cultura_quitena_horizontal.url,
  "cultura-quitena-vertical": maps_cultura_quitena_vertical.url,
  "festival-flores-horizontal": maps_festival_flores_horizontal.url,
  "festival-flores-vertical": maps_festival_flores_vertical.url,
  "memorias-quito-horizontal": maps_memorias_quito_horizontal.url,
  "memorias-quito-vertical": maps_memorias_quito_vertical.url,
  "musica-en-vivo-horizontal": maps_musica_en_vivo_horizontal.url,
  "musica-en-vivo-vertical": maps_musica_en_vivo_vertical.url,
  // The projects' provisional maps are the same drawing as Cultura Quiteña's.
  ...Object.fromEntries(
    ["proyecto-1", "proyecto-2", "proyecto-3"].flatMap((id) => [
      [`${id}-horizontal`, maps_cultura_quitena_horizontal.url],
      [`${id}-vertical`, maps_cultura_quitena_vertical.url],
    ]),
  ),
};

const fonts: Record<string, string> = {
  "CocoGothic-Bold_trial": fonts_CocoGothic_Bold_trial.url,
  "CocoGothic-Italic_trial": fonts_CocoGothic_Italic_trial.url,
  CocoGothic_trial: fonts_CocoGothic_trial.url,
  "CreatoDisplay-Black": fonts_CreatoDisplay_Black.url,
  "CreatoDisplay-Bold": fonts_CreatoDisplay_Bold.url,
  "CreatoDisplay-Regular": fonts_CreatoDisplay_Regular.url,
  "CreatoDisplay-RegularItalic": fonts_CreatoDisplay_RegularItalic.url,
};

export const iconUrl = (kind: IconKind): string => icons[kind];
export const categoryIconUrl = (category: Category): string => categoryIcons[category];
export const eventImageUrl = (eventId: string): string | undefined => eventImages[eventId];
export const audioUrl = (clip: string): string | undefined => audioClips[clip];
export const mapUrl = (eventId: string, layout: "horizontal" | "vertical"): string | undefined =>
  mapImages[`${eventId}-${layout}`];

const face = (family: string, file: string, rest: string) =>
  `@font-face{font-family:${family};src:url("${fonts[file] ?? ""}");${rest}}`;
const numerals = "unicode-range:U+0030-0039,U+003A,U+002E";

// Coco Gothic trial replaces numerals with demo glyphs, so digits fall back to Creato.
export const fontFaceCss = [
  face("Creato", "CreatoDisplay-Regular", "font-weight:400;font-display:swap"),
  face("Creato", "CreatoDisplay-Black", "font-weight:900;font-display:swap"),
  face("Coco", "CocoGothic_trial", "font-weight:400;font-display:swap"),
  face("Coco", "CocoGothic-Italic_trial", "font-style:italic;font-weight:400;font-display:swap"),
  face("Coco", "CocoGothic-Bold_trial", "font-weight:700;font-display:swap"),
  face("Coco", "CreatoDisplay-Regular", `font-weight:400;${numerals}`),
  face("Coco", "CreatoDisplay-Bold", `font-weight:700;${numerals}`),
  face("Coco", "CreatoDisplay-RegularItalic", `font-weight:400;font-style:italic;${numerals}`),
].join("");
