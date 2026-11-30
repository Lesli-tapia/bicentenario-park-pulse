import {segmentAt} from './timeline.js';
export const routeFiles = [1,2,3,4,5].map(n => `ruta-0${n}`);
export class AudioController {
  constructor(onChange) { this.onChange = onChange; this.generation = 0; this.active = false; this.element = null; this.routeEnabled = false; this.routeIndex = -1; }
  stop() {
    this.generation++; this.routeEnabled = false; this.routeIndex = -1; this.lastRouteEnd = null;
    if (this.element) { this.element.pause(); this.element.src = ''; this.element = null; }
    globalThis.speechSynthesis?.cancel(); this.active = false; this.onChange?.();
  }
  async measure(files, fallback) {
    return Promise.all(files.map(file => new Promise(resolve => {
      const a = new Audio(`/assets/audio/${file}.mp3`);
      let done = false;
      const end = value => { if(done)return; done=true; clearTimeout(timer); a.removeAttribute('src'); a.load(); resolve(value); };
      const timer = setTimeout(() => end(fallback), 4000);
      a.onloadedmetadata = () => end(Number.isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 : fallback);
      a.onerror = () => end(fallback); a.preload = 'metadata';
    })));
  }
  async play(files, text, gap = 400) {
    this.stop(); const generation = this.generation; this.active = true; this.onChange?.();
    if(!files.length){this.speak(text);return;}
    for (const file of files) {
      if (generation !== this.generation) return;
      const ok = await new Promise(resolve => {
        const a = new Audio(`/assets/audio/${file}.mp3`); this.element = a;
        a.onended = () => resolve(true); a.onerror = () => resolve(false);
        a.play().catch(() => resolve(false));
      });
      if (generation !== this.generation) return;
      if (!ok) { this.stop(); this.speak(text); return; }
      await new Promise(resolve => setTimeout(resolve, gap));
    }
    if (generation === this.generation) { this.active = false; this.element = null; this.onChange?.(); }
  }
  speak(text) {
    if (!globalThis.speechSynthesis) return;
    this.active = true; this.onChange?.();
    const u = new SpeechSynthesisUtterance(text); u.lang='es-EC'; u.rate=.85;
    u.onend = u.onerror = () => {this.active=false; this.onChange?.();};
    speechSynthesis.speak(u);
  }
  toggleRoute() { if(this.routeEnabled) this.stop(); else { this.stop(); this.routeEnabled=true; this.active=true; this.onChange?.(); } }
  syncRoute(elapsed, durations, gap) {
    if (!this.routeEnabled) return;
    const segment = segmentAt(elapsed, durations, gap);
    if (!segment) { if (!this.element || this.element.ended) {this.active=false;this.onChange?.();} return; }
    if (segment.gap) { this.element?.pause(); return; }
    if (segment.index !== this.routeIndex) {
      this.element?.pause(); this.routeIndex=segment.index;
      if(this.files&&!this.files.length){this.element=null;const text=this.texts?.[segment.index];if(text&&globalThis.speechSynthesis){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='es-EC';u.rate=1;u.onend=()=>{if(segment.index===4)this.lastRouteEnd=Date.now()};speechSynthesis.speak(u);}return;}
      const a = new Audio(`/assets/audio/${(this.files||routeFiles)[segment.index]}.mp3`); this.element=a;
      a.onended = () => { if(segment.index===routeFiles.length-1) {this.lastRouteEnd=Date.now();this.active=false;this.routeEnabled=false;this.onChange?.();} };
      a.onloadedmetadata = () => {a.currentTime=Math.min(segment.offset/1000,Math.max(0,a.duration-.02));};
      a.onerror=()=>{this.active=false;this.onChange?.();};
      a.play().catch(()=>{this.active=false;this.onChange?.();});
    }
  }
}
