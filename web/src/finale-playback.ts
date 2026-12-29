import theme from '../generated/theme.json';
import {clamp,smooth} from './model';
import {spatial,contacts,contactTour,helix} from './finale-model';
import {TitlePlayback} from './title-playback';
const spatialSpeed=theme.FINALE.spatial_playback_speed;
export const finaleStages={
  evidence:['fleet','fleet-and-grid','tolerance','tolerance-and-dimension','sci-overview','contact-driven-cost'],
  spatial:['spatial-start','first-contact','pairwise-encounters','spatial-finish','fleet-start','fleet-flight','fleet-thousand','fleet-large'],
};
export const finaleFirstStage={evidence:0,spatial:5};
export const cornellScalingStages=[...finaleStages.spatial,'fleet-speedup'];
export type FinaleKind=keyof typeof finaleStages;
export type FinaleFrame={kind:FinaleKind;stage:number;progress:number;eased:number;fleetTime?:number;fleetHistory?:number[]};
export const finaleFrame=(kind:FinaleKind,stage:number,progress=1):FinaleFrame=>({kind,stage,progress:clamp(progress),eased:smooth(progress)});
export function physicalTime(f:FinaleFrame){
  if(f.kind!=='spatial')return null;
  if(f.stage===0)return 0;
  if(f.stage===1)return contacts[0].time*f.progress;
  if(f.stage===2)return contactTour(f.progress);
  if(f.stage===3)return contacts.at(-1)!.time+(spatial.duration-contacts.at(-1)!.time)*f.progress;
  if(f.stage===4)return 0;
  return f.fleetTime??helix.duration*f.progress;
}
export class FinalePlayback{
  stage=0;elapsed=0;playing=false;private last=0;
  private fleetClock=new TitlePlayback(helix.duration,theme.TITLE_SLIDE.playback.leg_seconds/spatialSpeed,theme.TITLE_SLIDE.playback.endpoint_hold_seconds/spatialSpeed);
  fleetPlaying=false;private reduced=false;
  constructor(public kind:FinaleKind,private withSpeedup=false){this.stage=finaleFirstStage[kind];}
  get stages(){return this.kind==='spatial'&&this.withSpeedup?cornellScalingStages:finaleStages[this.kind];}
  get duration(){
    const seconds=this.kind==='spatial'&&this.stage===8?theme.CORNELL_SCALING.speedup_reveal_seconds:theme.FINALE.durations[this.kind][this.stage];
    return seconds/(this.kind==='spatial'?spatialSpeed:1);
  }
  get complete(){return this.elapsed>=this.duration;}
  get frame(){
    const f=finaleFrame(this.kind,this.stage,this.duration?this.elapsed/this.duration:1);
    if(this.kind==='spatial'&&this.stage>=5){
      f.fleetTime=this.reduced?theme.TITLE_SLIDE.scene.physical_time:this.fleetClock.time;
      // Preserve the same physical trail length while speeding up wall time.
      if(!this.reduced)f.fleetHistory=this.fleetClock.history(theme.TITLE_SLIDE.scene.trail_seconds*this.fleetClock.legSeconds/helix.duration,theme.TITLE_SLIDE.scene.trail_samples);
    }
    return f;
  }
  enter(now:number,reduced=false){
    this.reduced=reduced;
    this.fleetClock.reset();
    this.select(finaleFirstStage[this.kind],now);
  }
  select(stage:number,now:number,animate=false){
    const wasFleet=this.kind==='spatial'&&this.stage>=5;
    this.stage=Math.max(finaleFirstStage[this.kind],Math.min(this.stages.length-1,stage));this.last=now;this.elapsed=animate?0:this.duration;this.playing=animate&&this.duration>0;
    if(this.kind==='spatial'&&this.stage>=5){
      if(!wasFleet)this.fleetClock.reset();
      this.fleetPlaying=!this.reduced;if(this.fleetPlaying)this.fleetClock.resume(now);
    }else{this.fleetPlaying=false;this.fleetClock.reset();}
  }
  update(now:number){
    if(this.fleetPlaying)this.fleetClock.update(now);
    if(!this.playing)return;
    const delta=Math.max(0,now-this.last)/1000;this.last=now;
    this.elapsed=Math.min(this.duration,this.elapsed+delta);
    if(this.complete)this.playing=false;
  }

  pause(now:number){this.update(now);this.playing=false;this.fleetClock.pause(now);this.fleetPlaying=false;}
  resume(now:number){
    if(this.reduced)return;
    if(!this.complete){this.last=now;this.playing=true;}
    if(this.kind==='spatial'&&this.stage>=5){this.fleetPlaying=true;this.fleetClock.resume(now);}
  }
  forward(now:number){if(!this.complete){this.select(this.stage,now);return 'hold';}if(this.stage===this.stages.length-1)return 'advance';this.select(this.stage+1,now,true);return 'hold';}
  back(now:number){if(this.stage===finaleFirstStage[this.kind])return 'previous';this.select(this.stage-1,now);return 'hold';}
}
