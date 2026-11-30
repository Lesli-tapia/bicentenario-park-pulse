import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {events} from '../public/events.js';
import {summarize,validateReview} from '../public/review-model.js';
export function reviewStore(filename=process.env.REVIEWS_DB||path.resolve('data/recommendations.sqlite')){
 fs.mkdirSync(path.dirname(filename),{recursive:true});const db=new DatabaseSync(filename);db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS recommendations (id TEXT PRIMARY KEY, event TEXT NOT NULL, session TEXT NOT NULL, visit TEXT NOT NULL, body TEXT NOT NULL, UNIQUE(event,visit));');
 return {add(payload){const event=events.find(e=>e.id===payload?.event);const row=validateReview(payload,event);const existing=db.prepare('SELECT body FROM recommendations WHERE id=? OR (event=? AND visit=?)').get(row.id,row.event,row.visit);if(existing){const old=JSON.parse(existing.body);if(JSON.stringify(old)!==JSON.stringify(row))throw Error('La visita ya fue confirmada');return row.id;}db.prepare('INSERT INTO recommendations VALUES (?,?,?,?,?)').run(row.id,row.event,row.session,row.visit,JSON.stringify(row));return row.id;},get(id){const event=events.find(e=>e.id===id);if(!event)throw Error('Destino inválido');const rows=db.prepare('SELECT body FROM recommendations WHERE event=?').all(id).map(r=>JSON.parse(r.body));return {...summarize(event,rows),ids:rows.map(r=>r.id),visits:rows.map(r=>r.visit)};},close(){db.close()}};
}
export async function handleRecommendations(req,res,url,store){
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 if(!store)return reply(503,{error:'Almacenamiento compartido no disponible'});
 try{if(req.method==='GET')return reply(200,store.get(url.searchParams.get('event')));if(req.method!=='POST')return reply(405,{error:'Método no permitido'});if(!req.headers['content-type']?.startsWith('application/json'))return reply(415,{error:'Se requiere JSON'});let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>8192)return reply(413,{error:'Solicitud demasiado grande'});}const id=store.add(JSON.parse(body));reply(200,{id});}catch{reply(400,{error:'Opinión inválida o visita ya confirmada'});}
}
