import fs from 'node:fs';import assert from 'node:assert/strict';
const tabs=await(await fetch('http://127.0.0.1:9339/json')).json();const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const pending=new Map;ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)(m);pending.delete(m.id)}};const call=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const js=async expression=>{const m=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(m.result.exceptionDetails)throw Error(JSON.stringify(m.result.exceptionDetails));return m.result.result.value};const wait=()=>new Promise(r=>setTimeout(r,500));const click=async sel=>{assert.ok(await js(`!!document.querySelector(${JSON.stringify(sel)})`),sel);await js(`document.querySelector(${JSON.stringify(sel)}).click()`);await wait()};
await call('Page.navigate',{url:'http://localhost:8080/?demo=1'});await wait();await js('localStorage.clear();location.reload()');await wait();
const errors=[];await call('Runtime.enable');ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params)});
const result=[];const sequence=['festival-flores','cultura-quitena','musica-en-vivo','memorias-quito','festival-flores'];
for(let visit=0;visit<sequence.length;visit++){
 const event=sequence[visit];if(visit){await click('[data-action="more"]');assert.equal(await js('document.querySelectorAll("[data-event]").length'),3);await click(`[data-event="${event}"]`)}
 for(const mode of ['walk','ride']){
 if(mode==='ride'){await js("location.hash='evento'");await wait()}
 await click(`[data-action="${mode}"]`);
 const state=await js("JSON.parse(localStorage.getItem('bicentenario-visit'))");assert.equal(state.event||'festival-flores',event);
 if(mode==='ride'){assert.equal(state.request.event,event);assert.ok(await js('!!document.querySelector("#qr svg")'));}
 if(mode==='walk')assert.ok(await js('!!document.querySelector("#walker")'));
 const total=mode==='ride'?14000:state.durations.reduce((s,v)=>s+v,0)+8800+3000;
 await js(`window.realNow ||= Date.now.bind(Date);Date.now=()=>realNow()+${total+500}`);await wait();assert.equal(await js('location.hash'),'#llegada');
 await js(`Date.now=()=>realNow()+${total+9000}`);await wait();assert.equal(await js('location.hash'),'#valoracion');
 await click('[data-star="5"]');await click('[data-action="yes"]');await click('[data-tag="ENTRETENIDO"]');await click('[data-action="tags"]');assert.equal(await js('location.hash'),'#gracias');
 await js('Date.now=realNow');result.push({event,mode,origin:state.origin||'information',qr:mode==='ride'});
 }
}
const rows=await js("Object.values(JSON.parse(localStorage.getItem('bicentenario-reviews')))");assert.equal(rows.length,10);assert.equal(new Set(rows.map(r=>r.event)).size,4);assert.equal(errors.length,0);fs.writeFileSync('artifacts/multi-event-qa.json',JSON.stringify({result,reviews:rows.length,errors},null,2));console.log('OK: 10 visitas, cuatro eventos, dos movilidades, QR, origen, estrellas, etiquetas y cero excepciones. Reloj acelerado.');ws.close();process.exit(0);
