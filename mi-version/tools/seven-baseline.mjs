import fs from 'node:fs';import {call,wait,shot,metrics,close} from './qa-cdp.mjs';
await call('Emulation.setDeviceMetricsOverride',{width:430,height:963,deviceScaleFactor:1,mobile:true});await call('Page.navigate',{url:'http://localhost:8080/'});await wait(1200);await shot('seven-before');fs.writeFileSync('artifacts/seven-before.json',JSON.stringify(await metrics(),null,2));close();
