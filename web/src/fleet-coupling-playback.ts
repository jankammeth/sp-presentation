import theme from '../generated/theme.json';
import {couplingFleet,couplingContacts} from './fleet-coupling-model';
import {clamp} from './model';
const C=theme.FLEET_COUPLING;
export const couplingStages=['fleet-start','first-pair','shared-robot','remaining-pairs','coupled-fleet'];
export type CouplingFrame={stage:number;progress:number;time:number;reduction:boolean};
export function couplingFrame(stage:number,progress=1,reduction=false):CouplingFrame{
  const u=clamp(progress),first=couplingContacts[0].time,second=couplingContacts[1].time,last=couplingContacts.at(-1)!.time;
  let time=0;
  if(stage===1)time=first*Math.min(1,u/C.first_travel_share);
  if(stage===2)time=first+(second-first)*Math.min(1,u/C.second_travel_share);
  if(stage===3){
    // Each next encounter receives a short exact-time dwell. All robots still
    // share this one physical clock; no coordinates or coefficients are morphed.
    const step=u*(couplingContacts.length-2),i=Math.min(Math.floor(step),couplingContacts.length-3);
    const a=couplingContacts[i+1].time,b=couplingContacts[i+2].time;
    time=a+(b-a)*Math.min(1,(step-i)/C.tour_travel_share);
  }
  if(stage===4)time=last+(couplingFleet.duration-last)*u;
  return {stage,progress:u,time,reduction:reduction&&stage===couplingStages.length-1&&u===1};
}
export class CouplingPlayback{
  stage=0;elapsed=0;playing=false;private reduction=false;private last=0;private suspended=false;
  get duration(){return C.durations[this.stage]/C.playback_speed;}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return couplingFrame(this.stage,this.duration?this.elapsed/this.duration:1,this.reduction);}
  enter(now:number,reduced=false){this.select(reduced?couplingStages.length-1:1,now,!reduced);}
  hold(now:number){this.select(couplingStages.length-1,now);this.reduction=true;}
  select(stage:number,now:number,animate=false){
    this.stage=Math.max(0,Math.min(couplingStages.length-1,stage));
    this.reduction=false;
    this.elapsed=animate?0:this.duration;this.last=now;this.playing=animate&&this.duration>0;this.suspended=false;
  }
  update(now:number){
    if(!this.playing)return;
    let delta=Math.max(0,now-this.last)/1000;this.last=now;
    // Continue through every encounter automatically, retaining unused wall time
    // across phase boundaries. Exact-time contact dwells are in couplingFrame.
    while(this.playing){
      const remaining=this.duration-this.elapsed;
      if(delta<remaining){this.elapsed+=delta;break;}
      delta-=remaining;this.elapsed=this.duration;
      if(this.stage<couplingStages.length-1){this.stage++;this.elapsed=0;}
      else this.playing=false;
    }
  }
  pause(now:number){this.update(now);this.suspended=this.suspended||this.playing;this.playing=false;}
  resume(now:number){if(this.suspended&&!this.complete){this.last=now;this.playing=true;}this.suspended=false;}
  forward(now:number){
    if(!this.complete){this.select(couplingStages.length-1,now);return 'hold';}
    if(this.stage===couplingStages.length-1){
      if(this.reduction)return 'advance';
      this.reduction=true;return 'hold';
    }
    this.select(this.stage+1,now,true);return 'hold';
  }
  back(now:number){
    if(this.reduction){this.reduction=false;return 'hold';}
    if(this.stage===0)return 'previous';this.select(this.stage-1,now);return 'hold';
  }
}
