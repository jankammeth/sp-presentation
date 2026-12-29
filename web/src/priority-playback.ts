import theme from '../generated/theme.json';
import {priorityClip as clip} from './priority-model';
const P=theme.PRIORITY_PLANNING;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
export const priorityCues=['first-robot','second-robot','third-robot','remaining-robots','fleet-and-evidence'];
const rankGroups=[[0],[1],[2],[3,4,5]];
export function priorityStages(cue:number){
  let start=0;
  return (rankGroups[cue]??[]).flatMap(rank=>clip.planning[rank].map((frame,step)=>{
    const duration=step===0?P.free_seconds:P.contact_seconds,stage={rank,step,start,end:start+duration};start+=duration;return stage;
  }));
}
export function priorityDuration(cue:number){return cue===4?P.flight_seconds:priorityStages(cue).at(-1)!.end;}
export function priorityFrame(cue:number,progress=1){
  const u=clamp(progress),flight=cue===4,stages=priorityStages(flight?3:cue),elapsed=(flight?1:u)*stages.at(-1)!.end;
  const stage=stages.find(s=>elapsed<s.end)??stages.at(-1)!;
  const {rank,step}=stage,frames=clip.planning[rank],before=frames[Math.max(0,step-1)],after=frames[step],local=elapsed-stage.start;
  const mix=flight||cue===0||u===1||step===0?1:smooth((local-P.solve_delay)/P.solve_seconds);
  const reveal=flight||cue===0||u===1||step>0?1:smooth(local/P.path_reveal_seconds);
  const committed=mix===1&&after.nextContact===null;
  return {cue,progress:u,rank,step,before,after,mix,reveal,committed,flight,
    time:flight?clip.duration*u:null};
}
export type PriorityFrame=ReturnType<typeof priorityFrame>;
export class PriorityPlayback{
  cue=0;elapsed=0;playing=false;private last=0;private suspended=false;
  get duration(){return priorityDuration(this.cue);}
  get complete(){return this.cue===4&&this.elapsed>=this.duration;}
  get frame(){return priorityFrame(this.cue,this.duration?this.elapsed/this.duration:1);}
  select(cue:number,now:number,animate=false){this.cue=Math.max(0,Math.min(4,cue));this.last=now;this.elapsed=animate?0:this.duration;this.playing=animate&&this.duration>0;this.suspended=false;}
  enter(now:number,reducedMotion=false){this.select(reducedMotion?4:0,now,!reducedMotion);}
  update(now:number){
    if(!this.playing)return;
    this.elapsed+=Math.max(0,now-this.last)/1000;this.last=now;
    // Carry elapsed time across the former click boundaries without pausing.
    while(this.cue<4&&this.elapsed>=this.duration){this.elapsed-=this.duration;this.cue++;}
    if(this.complete){this.elapsed=this.duration;this.playing=false;}
  }
  pause(now:number){this.update(now);this.suspended=this.suspended||this.playing;this.playing=false;}
  resume(now:number){if(this.suspended&&!this.complete){this.last=now;this.playing=true;}this.suspended=false;}
  forward(now:number){if(!this.complete){this.select(4,now);return 'hold';}return 'advance';}
  back(now:number){this.select(0,now);return 'previous';}
}
