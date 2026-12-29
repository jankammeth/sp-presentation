import theme from '../generated/theme.json';
import {clamp,smooth} from './model';
import {reflectionSign} from './normalization-model';
const N=theme.NORMALIZATION;
export const normalizationStages=['planar','scaling','rotation','reflection','endpoints'] as const;
export const normalizationDurations=[0,N.scaling_seconds,N.rotate_seconds,N.reflect_seconds,N.endpoints_seconds];
export function normalizationFrame(stage:number,elapsed=normalizationDurations[stage]){
  const progress=stage===0?0:clamp(elapsed/normalizationDurations[stage]);
  const length=stage<1?0:stage===1?smooth((progress-.18)/.72):1;
  const time=length;
  const rotation=stage<2?0:stage===2?smooth(elapsed/N.rotate_seconds):1;
  const flip=reflectionSign>0?0:stage<3?0:stage===3?smooth(progress):1;
  const endpoints=stage<4?0:smooth(progress);
  const entered=stage===0?0:stage===1?smooth(progress/.24):1;
  // A transient exact mirror explains the convention even when no flip is needed.
  const reflectionCue=stage===3&&progress<1?smooth(elapsed/N.reflection_fade_in_seconds)*
    (1-smooth((elapsed-(N.reflect_seconds-N.reflection_fade_out_seconds))/N.reflection_fade_out_seconds)):0;
  return {stage,progress,length,time,rotation,flip,endpoints,entered,
    reflectionCue,
    omitHats:stage<2?0:stage===2?smooth(progress/.18):1,
    grid:stage===0?0:stage===1?smooth(progress/.16):1,
    axes:(stage<2?0:stage===2?smooth(elapsed/(N.rotate_seconds*.2)):1),
  };
}
export type NormalizationFrame=ReturnType<typeof normalizationFrame>;
export function normalizationSummaryOpacity(frame:NormalizationFrame){
  const title=frame.stage===0?0:frame.stage===1?smooth(frame.progress*N.scaling_seconds/N.step_reveal_seconds):1;
  return {title,steps:[title,
    frame.stage<1?0:frame.stage===1?smooth((frame.progress*N.scaling_seconds-N.time_reveal_seconds)/N.step_reveal_seconds):1,
    frame.stage<2?0:frame.stage===2?smooth(frame.progress*N.rotate_seconds/N.step_reveal_seconds):1,
    frame.stage<3?0:frame.stage===3?smooth(frame.progress*N.reflect_seconds/N.reflection_fade_in_seconds):1],takeaway:frame.endpoints};
}
export class NormalizationPlayback{
  stage=0;elapsed=0;playing=false;private last=0;
  get duration(){return normalizationDurations[this.stage];}
  get complete(){return this.elapsed>=this.duration;}
  get cueEnd(){return this.stage<2?1:this.stage<4?3:4;}
  get frame(){return normalizationFrame(this.stage,this.elapsed);}
  select(stage:number,now:number,animate=false){
    this.stage=Math.max(0,Math.min(normalizationStages.length-1,stage));this.last=now;
    this.elapsed=animate?0:this.duration;this.playing=animate&&this.duration>0;
  }
  // The planar frame is a transition source, already held on the previous slide.
  enter(now:number,animate=true){this.select(1,now,animate);}
  reset(){this.select(0,0);}
  update(now:number){
    if(!this.playing)return;
    this.elapsed+=Math.max(0,now-this.last)/1000;this.last=now;
    // Rotation continues into reflection; scaling and the summary have their own holds.
    while(this.stage<this.cueEnd&&this.elapsed>=this.duration){this.elapsed-=this.duration;this.stage++;}
    if(this.complete){this.elapsed=this.duration;this.playing=false;}
  }
  pause(now:number){this.update(now);this.playing=false;}
  forward(now:number){
    if(this.stage<this.cueEnd||!this.complete){this.select(this.cueEnd,now);return 'hold';}
    if(this.stage===normalizationStages.length-1)return 'advance';
    this.select(this.stage+1,now,true);return 'hold';
  }
  back(now:number){if(this.stage<=1){this.reset();return 'previous';}this.select(this.stage<=3?1:3,now);return 'hold';}
}
