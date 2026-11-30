import fs from 'node:fs';
import {events} from '../public/events.js';
for(const e of events)for(const orientation of ['horizontal','vertical']){
 const wide=orientation==='horizontal';
 fs.writeFileSync(`public/assets/maps/${e.id}-${orientation}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${wide?'-549 0 2180 1453':'0 0 1082 1453'}"><title>Base provisional ${e.name}</title><rect x="-549" width="2180" height="1453" fill="#75CBD1"/><image href="/assets/maps/parque.jpeg" width="1082" height="1453"/>${wide?'<image href="/assets/maps/panorama.jpeg" x="-549" width="549" height="1453" preserveAspectRatio="xMinYMid slice"/><image href="/assets/maps/panorama.jpeg" x="1082" width="549" height="1453" preserveAspectRatio="xMaxYMid slice"/>':''}</svg>`);
}
