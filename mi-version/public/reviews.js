import {events} from './events.js';
import {summarize,mainTags,validateReview} from './review-model.js';
const KEY='bicentenario-opinions-v1',CACHE='bicentenario-shared-v1';
const read=key=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
let memory=read(KEY),shared=read(CACHE);let syncing=null;
export function anonymousSession(){let id;try{id=localStorage.getItem('bicentenario-anonymous-session')}catch{}if(!id){id=globalThis.crypto?.randomUUID?.()||'anon-'+Date.now().toString(36)+Math.random().toString(36).slice(2);try{localStorage.setItem('bicentenario-anonymous-session',id)}catch{}}return id;}
export function storeReview(row){const event=events.find(e=>e.id===row.event),clean=validateReview(row,event);memory={...read(KEY),...memory};if(!Object.values(memory).some(r=>r.event===clean.event&&r.visit===clean.visit)){memory[clean.id]=clean;write(KEY,memory);}return syncReviews();}
function localRows(){const current={...read(KEY),...memory};
 // Migrate former local opinions without treating fictional ratings/tags as votes.
 const old=Object.values(read('bicentenario-reviews')).filter(r=>!Object.values(current).some(n=>n.visit===r.visit&&n.event===(r.event||'festival-flores'))).map(r=>({...r,event:r.event||'festival-flores'}));
 return [...Object.values(current),...old];}
export function results(event){const cache=shared[event.id];let result;
 if(cache){const known=new Set(cache.ids);const pending=localRows().filter(r=>!known.has(r.id)&&!cache.visits.includes(r.visit));const extra=summarize(event,pending);const frequencies={...cache.frequencies};for(const [t,n]of Object.entries(extra.frequencies))frequencies[t]=(frequencies[t]||0)+n;const ratingCount=cache.ratingCount+extra.ratingCount,ratingSum=cache.ratingSum+extra.ratingSum;result={ratingCount,ratingSum,average:ratingCount?ratingSum/ratingCount:null,mainTags:mainTags(event,frequencies),shared:true};}
 else result={...summarize(event,localRows()),shared:false};
 return {...result,rating:result.average??event.initialRating,demo:result.ratingCount===0&&event.initialRating!==null};
}
export async function refreshReviews(id){try{const response=await fetch('/api/recommendations?event='+encodeURIComponent(id),{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!response.ok)throw Error();const data=await response.json();if(data.event!==id||!Array.isArray(data.ids)||!Array.isArray(data.visits))throw Error();shared[id]=data;write(CACHE,shared);return true}catch{return false}}
export function syncReviews(){if(syncing)return syncing;syncing=(async()=>{memory={...read(KEY),...memory};for(const row of Object.values(memory)){if(row.synced)continue;try{const response=await fetch('/api/recommendations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(row),signal:AbortSignal.timeout(4000)});if(!response.ok)continue;row.synced=true;write(KEY,memory);await refreshReviews(row.event);}catch{break}}})().finally(()=>syncing=null);return syncing;}
window.addEventListener('online',()=>syncReviews());
