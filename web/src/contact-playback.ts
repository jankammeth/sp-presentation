/** Replay the continuous website solution, not the grid-constrained SCP iterate.
 * The archived event controls the stop. No search, solver or geometric morph.
 */
import theme from '../generated/theme.json';
import {scene,timing,contactTime,distance,clamp,smooth} from './model';
import {encounterPassFrame} from '../vendor/website-math';
export const contactArrival=contactTime/scene.duration*timing.flightSeconds;
const C=theme.CONTACT_REPLAY;
export const contactReplaySeconds=C.intro_seconds+
  contactArrival/theme.CONTACT_REPLAY.playback_speed;
export const contactContinuationSeconds=(timing.flightSeconds-contactArrival)/theme.CONTACT_REPLAY.playback_speed;
export const contactStages=['trajectories','replay','continue'] as const;

export function contactFrame(stage:number,elapsed=stage===2?contactContinuationSeconds:contactReplaySeconds){
  const local=Math.max(0,Math.min(contactReplaySeconds,elapsed));
  const playback=stage>1?contactArrival:Math.min(contactArrival,
    Math.max(0,local-C.intro_seconds)*C.playback_speed);
  const continuation=Math.max(0,Math.min(contactContinuationSeconds,elapsed));
  // The presenter already supplied the website's contact dwell. Resume just
  // after it, retaining the source camera and emphasis as physical time advances.
  const sourceElapsed=stage===2?contactArrival+timing.pauseSeconds+
    continuation*theme.CONTACT_REPLAY.playback_speed:playback;
  const frame=encounterPassFrame(timing,1,sourceElapsed/timing.passSeconds);
  // Assign the saved time exactly on arrival (avoid clock roundoff).
  const time=stage===2?(continuation===0?contactTime:continuation>=contactContinuationSeconds?scene.duration:frame.time):
    stage===0?0:playback>=contactArrival?contactTime:frame.time;
  const introProgress=stage===0?0:stage>1?1:clamp(local/C.intro_seconds);
  const actors=smooth((introProgress-C.spawn_start)/(C.spawn_end-C.spawn_start));
  return {...frame,time,distance:distance(time),
    introProgress,actors,
    // One camera rotates the visible paths from the previous overhead pose.
    // Physical motion begins only after the camera and drone entrance settle.
    camera:introProgress<1?1-smooth(introProgress):frame.camera,
    samples:1-smooth(introProgress/C.samples_fade_end),
    pathHandoff:smooth((introProgress-C.path_handoff_start)/(C.path_handoff_end-C.path_handoff_start)),
    atContact:stage>0&&time===contactTime,
    nameContact:stage===1&&time===contactTime,highlightContact:stage>0&&time>=contactTime};
}
export type ContactFrame=ReturnType<typeof contactFrame>;

/** One time coordinate drives robot poses, rotor phase and the distance cursor. */
export class ContactPlayback {
  stage=0;elapsed=0;playing=false;private last=0;
  get duration(){return this.stage===2?contactContinuationSeconds:contactReplaySeconds;}
  get frame(){return contactFrame(this.stage,this.elapsed);}
  get complete(){return this.stage>0&&this.elapsed>=this.duration;}
  update(now:number){
    if(!this.playing)return;
    this.elapsed=Math.min(this.duration,this.elapsed+Math.max(0,now-this.last)/1000);
    this.last=now;if(this.complete)this.playing=false;
  }
  reset(){this.stage=0;this.elapsed=0;this.playing=false;}
  enter(now:number,animate=true){this.select(1,now,animate);}
  pause(now:number){this.update(now);this.playing=false;}
  select(stage:number,now:number,animate=false){
    this.stage=Math.round(clamp(stage/2)*2);this.last=now;
    this.elapsed=this.stage===0||animate?0:this.duration;
    this.playing=animate&&this.stage>0;
  }
  forward(now:number){
    // Arrival reveals the contact label and plot point together, without a cue.
    if(this.stage>0&&!this.complete){this.select(this.stage,now);return 'hold';}
    if(this.stage===2)return 'advance';
    this.select(this.stage+1,now,true);return 'hold';
  }
  back(now:number){
    // Stage zero is only the first animation frame, never a separate click stop.
    if(this.stage<=1){this.reset();return 'previous';}
    this.select(this.stage-1,now);return 'hold';
  }
}
