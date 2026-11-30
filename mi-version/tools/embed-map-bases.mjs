import fs from 'node:fs';
for(const file of fs.readdirSync('public/assets/maps').filter(f=>f.endsWith('.svg'))){let s=fs.readFileSync('public/assets/maps/'+file,'utf8');for(const name of ['parque','panorama'])s=s.replaceAll('/assets/maps/'+name+'.jpeg','data:image/jpeg;base64,'+fs.readFileSync('public/assets/maps/'+name+'.jpeg').toString('base64'));fs.writeFileSync('public/assets/maps/'+file,s)}
