import {destinationIcon} from './icons.js';
import {routeGeometry,routeNodes} from './events.js';
// Coordenadas en píxeles de Mapa_indicaciones.jpeg. La vista previa y la ruta comparten esta geometría.
export const route = {
  image: '/assets/maps/parque.jpeg', width: 1082, height: 1453,
  start: [431, 1290], end: [902, 330],
  path: 'M431 1290 C470 1060 489 870 470 715 C650 714 798 658 902 330',
  stops: [0, .23, .46, .73, 1],
};
export function routeProgress(elapsed, durations, gap) {
  let start=0;
  for(let i=0;i<durations.length;i++) {
    const span=durations[i]+(i<durations.length-1?gap:0);
    if(elapsed<start+span) {
      const from=route.stops[i],to=route.stops[Math.min(i+1,route.stops.length-1)];
      return from+(to-from)*Math.max(0,Math.min(1,(elapsed-start)/span));
    }
    start+=span;
  }
  return 1;
}
// All destinations lie on the two original white paths. Shared junction: [470,715].
const cubic=(a,b,c,d,t)=>a.map((_,i)=>(1-t)**3*a[i]+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i]);
const trunk=Array.from({length:41},(_,i)=>cubic(routeGeometry.start,...routeGeometry.trunkControls,routeGeometry.junction,i/40));
const branch=Array.from({length:41},(_,i)=>cubic(routeGeometry.junction,...routeGeometry.branchControls,routeGeometry.end,i/40));
const network=[...trunk,...branch.slice(1)];
export const nodeIndex=routeNodes;
export function journey(origin='information',id='festival-flores'){
 const from=nodeIndex[origin]??0,to=nodeIndex[id]??80;
 const points=network.slice(Math.min(from,to),Math.max(from,to)+1);if(from>to)points.reverse();
 return {start:points[0],end:points.at(-1),path:points.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ')};
}
export function routeMap(large=false,event={id:'festival-flores',name:'Festival de las Flores e Interculturalidad'},origin='information') {
 const trip=journey(origin,event.id),wide=!large;
 const asset=event.maps?.[large?'vertical':'horizontal'];
 // Embed JPEG directly: nested SVG external images are not consistently supported by browsers.
 return `<svg class="map ${large?'large':''}" viewBox="${wide?'-549 0 2180 1453':'0 0 1082 1453'}" role="img" aria-label="Ruta desde ${origin} hacia ${event.name}">
 <image href="${asset||'/assets/maps/parque.jpeg'}" x="${wide?-549:0}" width="${wide?2180:1082}" height="1453"/>
 <path id="route" d="${trip.path}" fill="none" stroke="#3E5BA3" stroke-width="7" stroke-linecap="round" stroke-dasharray="14 13"/>
 <g transform="translate(${trip.start})"><circle r="17" fill="#3E5BA3"/><text x="-30" y="-25" text-anchor="end" fill="#24345C" font-size="34" font-family="Creato">INICIO</text></g>
 <g transform="translate(${trip.end})"><image class="destination-marker" href="${destinationIcon(event.category)}" x="-42" y="-108" width="84" height="108" preserveAspectRatio="xMidYMax meet"/><text x="-28" y="-35" text-anchor="end" fill="#24345C" font-size="34" font-family="Creato">LLEGADA</text></g>
 <g id="walker" transform="translate(${trip.start})"><circle class="beacon" r="26" fill="#F2AC57" opacity=".6"/><svg x="-31" y="-86" width="66" height="103" viewBox="350 180 150 235"><image href="/assets/icons/Icono de_tu estas aqui.svg" width="841.89" height="595.28"/></svg></g></svg>`;
}
