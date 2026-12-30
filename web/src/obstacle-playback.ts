import theme from '../generated/theme.json';
import {obstacleClip} from './obstacle-model';
const B=theme.BUILDING_OBSTACLES;
export const obstacleCues=['building','sphere-cover','flight'];
export function obstacleFrame(cue:number,progress=1){
  const u=Math.max(0,Math.min(1,progress)),s=u*u*(3-2*u);
  return {cue,progress:u,time:cue===2?obstacleClip.duration*u:0,cameraProgress:cue===2?u*B.camera_progress_span:0,
    coverOpacity:cue===0?0:cue===1?B.cover_reveal_opacity*s:B.cover_reveal_opacity+(B.cover_flight_opacity-B.cover_reveal_opacity)*Math.min(1,u*8),
    routeOpacity:cue===2?Math.min(1,u*12):0};
}
export type ObstacleFrame=ReturnType<typeof obstacleFrame>;
export class ObstaclePlayback{
  cue=0;elapsed=0;playing=false;private last=0;private suspended=false;
  constructor(private readonly cornell=false){}
  get duration(){return B.cue_seconds[this.cue]/(this.cornell&&this.cue===2?theme.CORNELL_OBSTACLES.playback_speed:1);}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return obstacleFrame(this.cue,this.duration?this.elapsed/this.duration:1);}
  select(cue:number,now:number,animate=false){this.cue=Math.max(0,Math.min(2,cue));this.last=now;this.elapsed=animate?0:this.duration;this.playing=animate&&this.duration>0;this.suspended=false;}
  enter(now:number){this.select(this.cornell?0:2,now,!this.cornell);}
  update(now:number){if(!this.playing)return;this.elapsed=Math.min(this.duration,this.elapsed+Math.max(0,now-this.last)/1000);this.last=now;if(this.complete)this.playing=false;}
  // When decoding an archived view, the physical clock follows the displayed
  // frame. Rebase wall time here too so a decoder failure can resume live.
  sample(now:number,progress:number){
    if(!this.playing)return;
    this.elapsed=this.duration*progress;this.last=now;
    if(this.complete)this.playing=false;
  }
  pause(now:number,freezeFrame=false){if(!freezeFrame)this.update(now);this.suspended=this.suspended||this.playing;this.playing=false;}
  resume(now:number){if(this.suspended&&!this.complete){this.last=now;this.playing=true;}this.suspended=false;}
  forward(now:number){if(!this.complete){this.select(this.cue,now);return 'hold';}if(this.cue===2)return 'advance';this.select(this.cue+1,now,!(this.cornell&&this.cue===0));return 'hold';}
  back(now:number){if(this.cue===0)return 'previous';this.select(this.cue-1,now);return 'hold';}
}
