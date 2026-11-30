export const config={api:'/api/crowd',wait:8000,verified:6000,arrival:8000,afterRoute:3000,audioGap:600,routeGap:2200,routeFallback:5000,walk:20000,ride:6000,visit:8000,exit:0};
import {events,routeInstructions} from './events.js';
export const event=events[0];
export const recommendations=events.slice(1).map(e=>[e.name,e.place,e.time,e.crowd,e.image,e.category,e.description,e.position]);
export const instructions=routeInstructions('information',event);
