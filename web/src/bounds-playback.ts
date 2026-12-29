import theme from '../generated/theme.json';
import {clamp,smooth} from './model';
import {corridor,activeBounds} from './bounds-model';
const B=theme.BOX_BOUNDS;
export const boundsCues=['bounded-problem','continuous-flight'];
export function boundsFrame(cue:number,progress=1){
  const u=clamp(progress),seconds=u*B.cue_seconds[cue];
  const reveal=cue===0?0:smooth(clamp(seconds/B.transition_seconds));
  const flight=cue===0?0:clamp((seconds-B.transition_seconds)/(B.cue_seconds[1]-B.transition_seconds));
  const time=corridor.duration*flight;
  return {cue,progress:u,time,plotOpacity:reveal,problemOpacity:1-reveal,
    boundsOpacity:1,active:activeBounds(time),accepted:cue===1&&u===1};
}
export type BoundsFrame=ReturnType<typeof boundsFrame>;
export class BoundsPlayback{
  cue=0;elapsed=0;playing=false;private last=0;private suspended=false;
  get duration(){return B.cue_seconds[this.cue];}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return boundsFrame(this.cue,this.duration?this.elapsed/this.duration:1);}
  enter(now:number){this.select(0,now);}
  select(cue:number,now:number,animate=false){this.cue=Math.max(0,Math.min(boundsCues.length-1,cue));this.last=now;this.elapsed=animate?0:this.duration;this.playing=animate&&this.duration>0;this.suspended=false;}
  update(now:number){if(!this.playing)return;this.elapsed=Math.min(this.duration,this.elapsed+Math.max(0,now-this.last)/1000);this.last=now;if(this.complete)this.playing=false;}
  pause(now:number){this.update(now);this.suspended=this.suspended||this.playing;this.playing=false;}
  resume(now:number){if(this.suspended&&!this.complete){this.last=now;this.playing=true;}this.suspended=false;}
  forward(now:number){if(!this.complete){this.select(this.cue,now);return 'hold';}if(this.cue===boundsCues.length-1)return 'advance';this.select(this.cue+1,now,true);return 'hold';}
  back(now:number){if(this.cue===0)return 'previous';this.select(this.cue-1,now);return 'hold';}
}
