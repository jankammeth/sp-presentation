/** Presenter rhythm for the archived SCI run: one explicit cycle, then repeats.
 * Contact discovery uses saved continuous minima; no solver or sampled search.
 */
import theme from '../generated/theme.json';
import {insertion} from './sci-model';
import {sciFrame,insertionView} from './sci-playback';
import {insertionTransition} from './insertion-transition';
import {clamp} from './model';
const I=theme.CONTACT_INSERTION;
export const insertionCues=['find-first','insert-first','solve-first','check-first','repeat-second','repeat-third'];
export type InsertionPhase='check'|'insert'|'solve';
export const insertionCueDuration=(cue:number)=>I.cue_phases[cue].reduce((a,b)=>a+b,0);
function firstSearchTime(progress:number){
  const target=insertion.frames[0].minimum.time,events=insertion.initializationEvents.filter(e=>e.time<target-1e-8);
  const hold=I.scan_dwell_share,travel=1-hold*events.length;
  let previousTime=0,previousProgress=0;
  for(const event of events){
    const arrival=previousProgress+(event.time-previousTime)/target*travel;
    if(progress<arrival)return previousTime+(progress-previousProgress)/travel*target;
    if(progress<arrival+hold)return event.time;
    previousTime=event.time;previousProgress=arrival+hold;
  }
  return progress===1?target:previousTime+(progress-previousProgress)/travel*target;
}
export function insertionFlowFrame(cue:number,progress=1){
  const u=clamp(progress),durations=I.cue_phases[cue];
  let phaseIndex=0,elapsed=u*insertionCueDuration(cue);
  while(phaseIndex<durations.length-1&&elapsed>=durations[phaseIndex]-1e-9){elapsed-=durations[phaseIndex];phaseIndex++;}
  const local=u===1?1:clamp(elapsed/durations[phaseIndex]);
  const phase:InsertionPhase=cue===0||cue===3?'check':cue===1?'insert':cue===2?'solve':(['insert','solve','check'] as const)[phaseIndex];
  const legacyStage=cue===0?(u===1?2:1):cue===1?3:cue===2?4:cue===3?5:cue===4?[6,7,8][phaseIndex]:[9,10,12][phaseIndex];
  const legacy=sciFrame('insertion',legacyStage,phase==='solve'?clamp(local/I.solve_reveal_fraction):1);
  const base=insertionView(legacy);
  const accepted=cue===5&&u===1;
  // Only initialization and the final accepted path have physical playback.
  // Intermediate checks inspect the saved minimum immediately and hold there.
  const flight=phase==='check'&&(cue===0||cue===5);
  const time=phase==='solve'?null:flight?(cue===0?firstSearchTime(u):insertion.duration*local):base.state.minimum.time;
  const view={...base,time,checked:accepted};
  const transition=phase==='solve'?insertionTransition(base.index,legacy.progress):undefined;
  const checkingFinal=cue===5&&(phase==='check'||phase==='solve'&&legacy.progress===1);
  return {cue,progress:u,phase,phaseProgress:local,legacy,view,transition,accepted,flight,
    heading:cue===0?'Initialization':'Contact insertion',
    status:accepted?'✓ Collision-free':checkingFinal?'Checking…':'× Colliding',
    violation:!accepted&&(phase==='insert'||phase==='check'&&(!flight||local===1)),
    count:view.state.contacts.length+(view.pending?1:0),
    checkedThrough:cue===5&&phase==='check'?time!:undefined,
    named:cue>=3};
}
export type InsertionFlowFrame=ReturnType<typeof insertionFlowFrame>;
export class InsertionFlowPlayback{
  cue=0;elapsed=0;playing=false;private last=0;private suspended=false;
  get duration(){return insertionCueDuration(this.cue);}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return insertionFlowFrame(this.cue,this.elapsed/this.duration);}
  enter(now:number,reduced=false){this.select(0,now,!reduced);}
  select(cue:number,now:number,animate=false){this.cue=Math.max(0,Math.min(insertionCues.length-1,cue));this.last=now;this.elapsed=animate?0:this.duration;this.playing=animate;this.suspended=false;}
  update(now:number){if(!this.playing)return;this.elapsed=Math.min(this.duration,this.elapsed+Math.max(0,now-this.last)/1000);this.last=now;if(this.complete)this.playing=false;}
  pause(now:number){this.update(now);this.suspended=this.suspended||this.playing;this.playing=false;}
  resume(now:number){if(this.suspended&&!this.complete){this.last=now;this.playing=true;}this.suspended=false;}
  forward(now:number){if(!this.complete){this.select(this.cue,now);return 'hold';}if(this.cue===insertionCues.length-1)return 'advance';this.select(this.cue+1,now,true);return 'hold';}
  back(now:number){if(this.cue===0)return 'previous';this.select(this.cue-1,now);return 'hold';}
}
