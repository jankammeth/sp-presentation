/** Cornell teaching sequence. Physical flight uses archived solutions.
 * Source: the original SP three-robot archive in assets/sci-chapter/insertion.json.
 * Pulling transitions are display-only; only flight uses physical time.
 */
import theme from '../generated/theme.json';
import {insertion,separation,position,type Contact} from './sci-model';
import {clamp} from './model';
import {createInsertionTransition,type InsertionTransition} from './insertion-transition';
export {insertion,position,separation};
export const finalIndex=insertion.frames.length-1;
const C=theme.CORNELL_FLEET;
const pullingTransition=createInsertionTransition(insertion.frames);
export const finalContacts=[...insertion.frames.at(-1)!.contacts].sort((a,b)=>a.time-b.time);
export const fleetCues=['finished-flight','algorithm','reduction'];
const firstSolveStart=C.search_seconds+C.insert_seconds;
const repeatStart=firstSolveStart+C.solve_seconds;
const repeatCycle=C.repeat_check_seconds+C.repeat_insert_seconds+C.repeat_solve_seconds;
export const algorithmDuration=repeatStart+(finalIndex-1)*repeatCycle+C.repeat_hold_seconds;
export const fleetDurations=[C.flight_seconds+finalContacts.length*C.contact_dwell_seconds,
  algorithmDuration+C.replay_seconds,0];
export type FleetPhase='result'|'check'|'insert'|'solve'|'replay'|'accepted';

/** Stops at exact contact times while keeping flight and plot cursor identical. */
export function resultTime(seconds:number){
  let wall=0,previous=0;
  for(const contact of finalContacts){
    const travel=(contact.time-previous)/insertion.duration*C.flight_seconds;
    if(seconds<wall+travel)return previous+(seconds-wall)/C.flight_seconds*insertion.duration;
    wall+=travel;
    if(seconds<wall+C.contact_dwell_seconds)return contact.time;
    wall+=C.contact_dwell_seconds;previous=contact.time;
  }
  return Math.min(insertion.duration,previous+(seconds-wall)/C.flight_seconds*insertion.duration);
}

export function cornellFleetFrame(cue:number,seconds=fleetDurations[cue]){
  const elapsed=Math.max(0,Math.min(seconds,fleetDurations[cue])),u=fleetDurations[cue]?clamp(elapsed/fleetDurations[cue]):1;
  let index=finalIndex,phase:FleetPhase='result',time:number|null=insertion.duration,opacity=1;
  let pending:Contact|null=null,activePair:number[]=[],showDrones=true,violation=false;
  let contacts:Contact[]=finalContacts,oldIndex:number|null=null;
  let transition:InsertionTransition|undefined,pullProgress=1;
  const solve=(from:number,progress:number)=>{
    // Same display-only pull as the SP presentation. The archived state stays
    // untouched; the interpolated drawing is never a physical or solver state.
    index=from+1;phase='solve';time=null;showDrones=false;
    pullProgress=progress;transition=pullingTransition(index,progress);
    contacts=insertion.frames[index].contacts;
    pending=null;oldIndex=from;
  };
  if(cue===0){
    time=resultTime(elapsed);contacts=finalContacts.filter(c=>c.time<=time!+1e-9);
    activePair=finalContacts.find(c=>Math.abs(c.time-time!)<1e-8)?.pair??[];
  }else if(cue===1&&elapsed<algorithmDuration){
    // One presenter cue runs every check, insertion, and joint solve, then replays.
    if(elapsed<firstSolveStart){
      index=0;phase=elapsed<C.search_seconds?'check':'insert';contacts=[];
      time=insertion.frames[0].minimum.time*clamp(elapsed/C.search_seconds);
      violation=phase==='insert';activePair=violation?insertion.frames[0].minimum.pair:[];
      pending=phase==='insert'?insertion.frames[0].minimum:null;
    }else if(elapsed<=repeatStart){
      solve(0,clamp((elapsed-firstSolveStart)/C.solve_seconds));
    }else{
      const remaining=elapsed-repeatStart;
      const pass=Math.min(finalIndex-2,Math.floor(remaining/repeatCycle)),local=remaining-pass*repeatCycle,from=pass+1;
      index=from;contacts=insertion.frames[index].contacts;time=insertion.frames[index].minimum.time;
      activePair=insertion.frames[index].minimum.pair;violation=true;
      if(local<C.repeat_check_seconds)phase='check';
      else if(local<C.repeat_check_seconds+C.repeat_insert_seconds){phase='insert';pending=insertion.frames[index].minimum;}
      else {solve(from,clamp((local-C.repeat_check_seconds-C.repeat_insert_seconds)/C.repeat_solve_seconds));violation=false;activePair=[];}
    }
  }else{
    const replay=cue===2?1:clamp((elapsed-algorithmDuration)/C.replay_seconds);
    time=insertion.duration*replay;phase=replay===1?'accepted':'replay';
    activePair=finalContacts.find(c=>Math.abs(c.time-time!)<C.replay_contact_window)?.pair??[];
  }
  const state=insertion.frames[index];
  const collisionFree=!(phase==='solve'&&pullProgress<1)&&state.minimum.distance>=insertion.separation-1e-6;
  const sceneContacts=cue===0?contacts.filter(c=>Math.abs(c.time-time!)<1e-8):contacts;
  return {cue,elapsed,progress:u,index,phase,time,opacity,pending,activePair,contacts,sceneContacts,showDrones,violation,oldIndex,
    state,transition,contactCount:contacts.length+(pending?1:0),collisionFree,
    status:collisionFree?'✓ Collision-free':'× Colliding',algorithm:cue>=1,accepted:cue===0||phase==='accepted',boxesVisible:cue===2};
}
export type CornellFleetFrame=ReturnType<typeof cornellFleetFrame>;

export class CornellFleetPlayback{
  cue=0;elapsed=0;playing=false;private last=0;private suspended=false;
  get duration(){return fleetDurations[this.cue];}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return cornellFleetFrame(this.cue,this.elapsed);}
  select(cue:number,now:number,animate=false){this.cue=Math.max(0,Math.min(fleetCues.length-1,cue));this.elapsed=animate?0:this.duration;this.playing=animate&&this.duration>0;this.last=now;this.suspended=false;}
  enter(now:number,reduced=false){this.select(0,now,!reduced);}
  update(now:number){if(!this.playing)return;this.elapsed=Math.min(this.duration,this.elapsed+Math.max(0,now-this.last)/1000);this.last=now;if(this.complete)this.playing=false;}
  forward(now:number){if(!this.complete){this.select(this.cue,now);return 'hold';}if(this.cue===fleetCues.length-1)return 'advance';this.select(this.cue+1,now,true);return 'hold';}
  back(now:number){if(this.cue===0)return 'previous';this.select(this.cue-1,now);return 'hold';}
  pause(now:number){this.update(now);this.suspended=this.suspended||this.playing;this.playing=false;}
  resume(now:number){if(this.suspended&&!this.complete){this.last=now;this.playing=true;}this.suspended=false;}
}
