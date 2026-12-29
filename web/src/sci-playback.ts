import theme from '../generated/theme.json';
import {clamp,smooth} from './model';
import {arc,insertion,initialTime} from './sci-model';
const S=theme.SCI_CHAPTER;
export const arcDurations=S.durations.arc;
export const sciStages={
  arc:['loose-contacts','middle-contacts','fine-contacts'],
  coupling:['one-encounter','cubic-pieces','contact-laws','equation-block','second-encounter','shared-robot','coupled-system','reconstruct'],
  insertion:['free-cubics','free-flight','deepest-collision','insert-first','match-first','check-first','insert-second','match-second','check-second','insert-third','match-third','checked','final-flight'],
};
export type SciKind=keyof typeof sciStages;
export type SciFrame={kind:SciKind;stage:number;progress:number;eased:number;setting:number;plotScale:number};
export function sciFrame(kind:SciKind,stage:number,progress=1,setting?:number):SciFrame{
  const p=clamp(progress),index=Math.max(0,Math.min(2,kind==='arc'?stage:stage-1));
  // The error panel is one fixed snapshot per saved solution. Progress controls
  // the automatic dwell, never the plot or spatial geometry.
  const plotScale=arc.settings[setting??index].tolerance;
  return {kind,stage,progress:p,eased:smooth(p),setting:setting??index,plotScale};
}
export function insertionView(f:SciFrame){
  const s=f.stage,index=s<4?0:s<7?1:s<10?2:3;
  const matching=[4,7,10].includes(s),pending=[3,6,9].includes(s);
  const state=insertion.frames[index];
  const time=s===0?0:s===1?initialTime(f.progress):s===12?insertion.duration*f.progress:[2,3,5,6,8,9].includes(s)?state.minimum.time:null;
  return {index,state,matching,pending,previous:matching?insertion.frames[index-1]:null,time,
    reveal:matching?f.eased:1,checked:s>=11};
}
export class SciPlayback{
  stage=0;elapsed=0;playing=false;setting:number|undefined;private last=0;
  constructor(public kind:SciKind){}
  get duration(){return (this.kind==='arc'?arcDurations:S.durations[this.kind])[this.stage];}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return sciFrame(this.kind,this.stage,this.duration?this.elapsed/this.duration:1,this.setting);}
  select(stage:number,now:number,animate=false){this.stage=Math.max(0,Math.min(sciStages[this.kind].length-1,stage));this.last=now;this.elapsed=animate?0:this.duration;this.playing=animate&&this.duration>0;this.setting=undefined;}
  update(now:number){
    if(!this.playing)return;
    this.elapsed+=Math.max(0,now-this.last)/1000;this.last=now;
    while(this.kind==='arc'&&this.stage<sciStages.arc.length-1&&this.elapsed>=this.duration){this.elapsed-=this.duration;this.stage++;}
    if(this.complete){this.elapsed=this.duration;this.playing=false;}
  }
  pause(now:number){this.update(now);this.playing=false;}
  chooseSetting(setting:number,now:number){if(this.kind!=='arc')return;this.select(setting,now);}
  finish(now:number){this.select(this.kind==='arc'?sciStages.arc.length-1:this.stage,now);}
  forward(now:number){if(!this.complete){this.finish(now);return 'hold';}if(this.stage===sciStages[this.kind].length-1)return 'advance';this.select(this.stage+1,now,true);return 'hold';}
  back(now:number){if(this.stage===0)return 'previous';this.select(this.stage-1,now);return 'hold';}
}
