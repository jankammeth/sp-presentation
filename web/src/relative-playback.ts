/** Presenter state only. The archived relative curve is never flattened or morphed. */
import theme from '../generated/theme.json';
import {clamp,smooth} from './model';
import {relativeScene as scene,contactTime} from './relative-model';
const V=theme.RELATIVE_VIEW;
export const relativeStages=['bridge','example','trajectory','plane','disk'] as const;
export const relativeDurations=[0,V.introduce_seconds,
  V.setup_seconds+V.flight_seconds+V.contact_dwell_seconds,V.plane_seconds,V.rotate_seconds];

export function relativeFrame(stage:number,elapsed=relativeDurations[stage]){
  const progress=stage===0?0:clamp(elapsed/relativeDurations[stage]);
  const reframe=stage===0?0:stage===1?smooth((progress-.08)/.85):1;
  const bridge=stage===0?1:stage===1?1-smooth(progress/.35):0;
  const example=stage===0?0:stage===1?smooth((progress-.3)/.4):1;
  const shift=stage<2?0:stage===2?smooth(elapsed/(V.setup_seconds*.8)):1;
  let time=0,vector=example,trace=0,ball=0;
  if(stage>=2){
    ball=stage===2?smooth((elapsed/V.setup_seconds-.55)/.45):1;
    if(stage===2){
      // Introduce the new example at t=0, translate at t=0, then only go forward.
      const flight=Math.max(0,elapsed-V.setup_seconds);
      const arrival=V.flight_seconds*contactTime/scene.duration;
      time=flight<arrival?scene.duration*flight/V.flight_seconds:
        flight<arrival+V.contact_dwell_seconds?contactTime:
        Math.min(scene.duration,scene.duration*(flight-V.contact_dwell_seconds)/V.flight_seconds);
      trace=elapsed>=V.setup_seconds?1:0;
    }else {time=scene.duration;trace=1;vector=1-smooth(stage===3?progress/.25:1);}
  }
  const plane=stage<3?0:stage===3?smooth(progress):1;
  const statement=stage<3?0:stage===3?smooth((progress-.25)/.35):1;
  const rotation=stage===4?smooth(progress):0;
  return {stage,progress,reframe,example,shift,bridge,time,vector,trace,ball,plane,statement,rotation,
    actors:example*(1-smooth(shift/V.focus_start)),
    contact:trace&&time>=contactTime?1:0,
    definition:stage===0?0:stage<3?smooth(stage===1?(progress-.2)/.45:1):stage===3?1-smooth(progress/.2):0};
}
export type RelativeFrame=ReturnType<typeof relativeFrame>&{
  cornell?:boolean;
  physicalTrail?:boolean;
  physicalContact?:number;
  contactEnvelopes?:boolean;
  contactView?:number;
  resetPhase?:'fade-out'|'blank'|'fade-in';
};

export class RelativePlayback{
  stage=0;elapsed=0;playing=false;private last=0;
  get duration(){return relativeDurations[this.stage];}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return relativeFrame(this.stage,this.elapsed);}
  select(stage:number,now:number,animate=false){
    this.stage=Math.max(0,Math.min(4,stage));this.last=now;
    this.elapsed=animate?0:this.duration;this.playing=animate&&stage>0;
  }
  enter(now:number,animate=true){this.select(animate?1:2,now,animate);}
  reset(){this.select(0,0);}
  update(now:number){
    if(!this.playing)return;
    this.elapsed+=Math.max(0,now-this.last)/1000;this.last=now;
    // The drone introduction and sphere replay share one automatic opening cue.
    if(this.stage===1&&this.complete){this.elapsed-=this.duration;this.stage=2;}
    if(this.complete){this.elapsed=this.duration;this.playing=false;}
  }
  pause(now:number){this.update(now);this.playing=false;}
  forward(now:number){
    if(this.stage===1||!this.complete){this.select(Math.max(2,this.stage),now);return 'hold';}
    if(this.stage===4)return 'advance';
    this.select(this.stage+1,now,true);return 'hold';
  }
  back(now:number){
    if(this.stage<=2){this.reset();return 'previous';}
    this.select(this.stage-1,now);return 'hold';
  }
}
