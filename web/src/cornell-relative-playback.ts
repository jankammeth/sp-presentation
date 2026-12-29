/** Forward flight, a hidden drone reset, then the original relative replay. */
import theme from '../generated/theme.json';
import {clamp,smooth} from './model';
import {relativeScene as scene,contactTime} from './relative-model';
import {relativeFrame,relativeDurations,type RelativeFrame} from './relative-playback';

const C=theme.CORNELL_RELATIVE,V=theme.RELATIVE_VIEW;
export const cornellRelativeStages=['encounter','relative','plane'] as const;
const finish=C.camera_return_seconds+C.departure_seconds;
const fadeOut=finish+C.finish_hold_seconds,reset=fadeOut+C.reset_fade_seconds;
const fadeIn=reset+C.reset_blank_seconds,settled=fadeIn+C.reset_fade_seconds;
export const cornellRelativeCues={
  departure:C.camera_return_seconds,
  finish,fadeOut,reset,fadeIn,settled,
  relative:settled+C.handoff_hold_seconds,
};
export const cornellRelativeDurations=[C.approach_seconds,
  cornellRelativeCues.relative+relativeDurations[2],V.plane_seconds];

export function cornellRelativeFrame(stage:number,elapsed=cornellRelativeDurations[stage]):RelativeFrame{
  const progress=clamp(elapsed/cornellRelativeDurations[stage]);
  if(stage===2)return {...relativeFrame(3,elapsed),bridge:0,reframe:1,cornell:true};
  if(stage===1&&elapsed>=cornellRelativeCues.relative){
    // The semester transition translates the initial connector at t=0, then
    // plays the complete relative path. Reuse its timing and geometry verbatim.
    return {...relativeFrame(2,elapsed-cornellRelativeCues.relative),stage,progress,
      bridge:0,reframe:1,cornell:true,physicalTrail:true,contactEnvelopes:true,contactView:0};
  }
  let time=contactTime,contactView=0,physicalContact=0,actorOpacity=1;
  let resetPhase:RelativeFrame['resetPhase'];
  if(stage===0){
    time=contactTime*progress;
    contactView=smooth(1-(contactTime-time)/(scene.duration*C.contact_camera_fraction));
    physicalContact=progress===1?1:0;
  }else if(elapsed<cornellRelativeCues.departure){
    contactView=1-smooth(elapsed/C.camera_return_seconds);
    physicalContact=contactView;
  }else if(elapsed<cornellRelativeCues.reset){
    time=contactTime+(scene.duration-contactTime)*clamp((elapsed-cornellRelativeCues.departure)/C.departure_seconds);
    if(elapsed>=cornellRelativeCues.fadeOut){
      actorOpacity=1-smooth((elapsed-cornellRelativeCues.fadeOut)/C.reset_fade_seconds);
      resetPhase='fade-out';
    }
  }else{
    // Reset only while the drones, trails and connector are hidden. The grid,
    // frame and caption stay visible; no intermediate or backward pose is drawn.
    time=0;
    actorOpacity=smooth((elapsed-cornellRelativeCues.fadeIn)/C.reset_fade_seconds);
    resetPhase=elapsed<cornellRelativeCues.fadeIn?'blank':elapsed<cornellRelativeCues.settled?'fade-in':undefined;
  }
  return {...relativeFrame(1),stage,progress,bridge:0,reframe:1,example:1,cornell:true,
    time,shift:0,ball:0,vector:actorOpacity,trace:0,plane:0,statement:0,rotation:0,definition:1,
    actors:actorOpacity,physicalTrail:true,contactEnvelopes:true,contactView,physicalContact,
    contact:0,resetPhase};
}

export class CornellRelativePlayback{
  stage=0;elapsed=0;playing=false;private last=0;
  get duration(){return cornellRelativeDurations[this.stage];}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return cornellRelativeFrame(this.stage,this.elapsed);}
  select(stage:number,now:number,animate=false){
    this.stage=Math.max(0,Math.min(2,stage));this.last=now;
    this.elapsed=animate?0:this.duration;this.playing=animate;
  }
  enter(now:number,animate=true){this.select(0,now,animate);}
  reset(){this.stage=0;this.elapsed=0;this.playing=false;}
  update(now:number){
    if(!this.playing)return;
    this.elapsed+=Math.max(0,now-this.last)/1000;
    // The plane remains part of the scene, but no longer needs a separate click.
    if(this.stage===1&&this.complete){this.elapsed-=this.duration;this.stage=2;}
    this.elapsed=Math.min(this.duration,this.elapsed);
    this.last=now;if(this.complete)this.playing=false;
  }
  pause(now:number){this.update(now);this.playing=false;}
  resume(now:number){if(!this.complete){this.last=now;this.playing=true;}}
  forward(now:number){
    if(!this.complete||this.stage===1){this.select(this.stage===1?2:this.stage,now);return 'hold';}
    if(this.stage===2)return 'advance';
    this.select(this.stage+1,now,true);return 'hold';
  }
  back(now:number){
    if(this.stage===0){this.reset();return 'previous';}
    this.select(0,now);return 'hold';
  }
}
