export function routeDuration(durations, gap) { return durations.reduce((sum,d)=>sum+d,0)+gap*Math.max(0,durations.length-1); }
export function segmentAt(elapsed, durations, gap) {
  let start=0;
  for(let index=0;index<durations.length;index++) {
    if(elapsed<start+durations[index])return {index,offset:Math.max(0,elapsed-start),gap:false};
    start+=durations[index];
    if(index<durations.length-1&&elapsed<start+gap)return {index,offset:durations[index],gap:true};
    start+=gap;
  }
  return null;
}
export function phaseAt(kind, elapsed, duration, config) {
  if(kind==='ride') {
    if(elapsed<config.wait)return 'waiting';
    if(elapsed<config.wait+config.verified)return 'verified';
    if(elapsed<config.wait+config.verified+config.arrival)return 'arrived';
    return 'rating';
  }
  if(elapsed<duration+config.afterRoute)return 'walking';
  if(elapsed<duration+config.afterRoute+config.arrival)return 'arrived';
  return 'rating';
}
