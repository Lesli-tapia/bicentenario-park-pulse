// Pure functions shared by the browser and the recommendation API.
export function mainTags(event,frequencies={}){
 const order=[...new Set([...event.recommendationOptions,...event.tags])];
 const voted=order.filter(t=>(frequencies[t]||0)>0).sort((a,b)=>frequencies[b]-frequencies[a]||order.indexOf(a)-order.indexOf(b));
 return [...new Set([...voted,...event.tags])].slice(0,2);
}
export function validateReview(row,event){
 if(!row||!event||row.event!==event.id)throw Error('Destino inválido');
 for(const k of ['id','session','visit'])if(typeof row[k]!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(row[k]))throw Error('Identificador inválido');
 if(row.rating!==null&&(!Number.isInteger(row.rating)||row.rating<1||row.rating>5))throw Error('Valoración inválida');
 if(typeof row.recommend!=='boolean'||!Array.isArray(row.tags)||row.tags.length>event.recommendationOptions.length||row.tags.some(t=>!event.recommendationOptions.includes(t))||(!row.recommend&&row.tags.length))throw Error('Etiquetas inválidas');
 if(typeof row.at!=='string'||!Number.isFinite(Date.parse(row.at))||row.at.length>40)throw Error('Fecha inválida');
 return {id:row.id,event:row.event,session:row.session,visit:row.visit,rating:row.rating,recommend:row.recommend,tags:[...new Set(row.tags)],at:row.at};
}
export function summarize(event,rows){
 const frequencies=Object.fromEntries(event.recommendationOptions.map(t=>[t,0]));let sum=0,count=0;
 for(const row of rows){if(row.event!==event.id)continue;if(Number.isInteger(row.rating)&&row.rating>=1&&row.rating<=5){sum+=row.rating;count++;}if(row.recommend)for(const t of new Set(row.tags||[]))if(t in frequencies)frequencies[t]++;}
 return {event:event.id,ratingCount:count,ratingSum:sum,average:count?sum/count:null,frequencies,mainTags:mainTags(event,frequencies)};
}
