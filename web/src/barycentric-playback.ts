/** Automatic decomposition, click-started reconstruction, and an independent cost reveal. */
import theme from '../generated/theme.json';
import {clamp,smooth} from './model';
import {duration,count} from './barycentric-model';
const B=theme.BARYCENTRIC;
export const barycentricStages=['keyframes','trajectories','barycenter','reconstruction','orthogonal'] as const;
export const barycentricDurations=B.durations;
export const reconstructionPassSeconds=B.reconstruction_pass_seconds;
export function barycentricFrame(stage:number,elapsed=barycentricDurations[stage],costElapsed=stage>=4?elapsed:0){
  const progress=barycentricDurations[stage]?clamp(elapsed/barycentricDurations[stage]):1;
  let time=0,active=-1,completed=0;
  if(stage===1)time=duration*clamp(progress/B.flight_fraction);
  if(stage===2)time=duration*progress;
  if(stage===3){
    const [first,second]=reconstructionPassSeconds,replayElapsed=progress*barycentricDurations[stage];
    if(replayElapsed<first){
      active=0;time=duration*clamp((replayElapsed/first-B.equation_reveal_fraction)/(1-B.equation_reveal_fraction));
    }else{
      active=1;completed=1;time=duration*clamp((replayElapsed-first)/second);
    }
  }
  if(stage>=4){time=duration;completed=count;}
  const grey=stage<1?0:stage===1?smooth((progress-B.flight_fraction)/(1-B.flight_fraction)):1;
  const relativeDefinition=stage>=2?1:0;
  const reconstructionReveal=stage<3?0:stage===3?smooth(elapsed/(reconstructionPassSeconds[0]*B.equation_reveal_fraction)):1;
  const orthogonal=smooth(costElapsed/barycentricDurations[4]);
  return {stage,progress,time,active,completed,grey,relativeDefinition,reconstructionReveal,orthogonal,
    reconstruction:stage===3?1:0,
    barycentric:stage>=2?1:0,
    flight:stage===1?1-grey:0,
  };
}
export type BarycentricFrame=ReturnType<typeof barycentricFrame>;
export class BarycentricPlayback{
  stage=0;elapsed=0;costVisible=false;costElapsed=0;
  private motionPlaying=false;private costPlaying=false;private last=0;
  get duration(){return barycentricDurations[this.stage];}
  get complete(){return this.elapsed>=this.duration;}
  get motionComplete(){return this.stage===0||this.stage===4||(this.stage>=2&&this.complete);}
  get playing(){return this.motionPlaying||this.costPlaying;}
  get frame(){return barycentricFrame(this.stage,this.elapsed,this.costElapsed);}
  select(stage:number,now:number,animate=false){
    this.stage=Math.max(0,Math.min(barycentricStages.length-1,stage));this.last=now;
    this.elapsed=animate?0:this.duration;
    this.costVisible=this.stage===4;this.costElapsed=this.costVisible?this.elapsed:0;
    this.motionPlaying=animate&&this.stage>0&&this.stage<4;
    this.costPlaying=animate&&this.costVisible;
  }
  enter(now:number){this.select(1,now,true);}
  reset(){this.select(0,0);}
  update(now:number){
    if(!this.playing)return;
    const dt=Math.max(0,now-this.last)/1000;this.last=now;
    if(this.motionPlaying){
      this.elapsed+=dt;
      // Carry excess time into decomposition, then hold for the reconstruction click.
      while(this.stage<2&&this.elapsed>=this.duration){this.elapsed-=this.duration;this.stage++;}
      if(this.complete){this.elapsed=this.duration;this.motionPlaying=false;}
    }
    if(this.costPlaying){
      this.costElapsed=Math.min(barycentricDurations[4],this.costElapsed+dt);
      if(this.stage===4)this.elapsed=this.costElapsed;
      this.costPlaying=this.costElapsed<barycentricDurations[4];
    }
    if(this.motionComplete&&this.costVisible&&this.costElapsed>=barycentricDurations[4]){this.stage=4;this.elapsed=this.duration;}
  }
  pause(now:number){this.update(now);this.motionPlaying=false;this.costPlaying=false;}
  resume(now:number){
    this.last=now;this.motionPlaying=!this.motionComplete;
    this.costPlaying=this.costVisible&&this.costElapsed<barycentricDurations[4];
  }
  finish(now:number){
    this.select(this.stage<3?2:this.costVisible?4:3,now);
  }
  forward(now:number){
    this.update(now);
    if(this.stage<3){
      if(!this.motionComplete)this.select(2,now);else this.select(3,now,true);
      return 'hold';
    }
    if(!this.costVisible){
      this.costVisible=true;this.costElapsed=0;this.costPlaying=true;this.last=now;
      return 'hold';
    }
    if(!this.motionComplete||this.costElapsed<barycentricDurations[4]){this.finish(now);return 'hold';}
    return 'advance';
  }
  back(now:number){
    this.update(now);
    if(!this.costVisible){
      if(this.stage<3)return 'previous';
      this.select(2,now);return 'hold';
    }
    if(this.stage===4)this.select(3,now);
    this.costVisible=false;this.costElapsed=0;this.costPlaying=false;
    return 'hold';
  }
}
