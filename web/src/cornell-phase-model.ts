/** Endpoint parameter clock: replay whole checked states, never blend solutions. */
import archive from '../../assets/cornell-phase/tour.json';
import boundaryArchive from '../../assets/cornell-phase/boundaries.json';
import theme from '../generated/theme.json';
import type {Example} from './catalogue-model';

export const phaseTour=archive;
export const cornellPhaseStates=archive.states as Example[];
export const phaseStops=archive.holds;
const S=theme.CORNELL_PHASE;
export const phaseLegSeconds=S.move_seconds+S.hold_seconds;
export const phaseStopSeconds=phaseStops.map((_,i)=>i*phaseLegSeconds+(i>archive.slice_change_leg?S.slice_move_seconds-S.move_seconds:0));
export const cornellPhaseDuration=phaseStopSeconds.at(-1)!;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const u=clamp(x);return u*u*u*(10+u*(-15+6*u));};
export function cornellPhaseState(seconds:number){
  const elapsed=Math.max(0,Math.min(cornellPhaseDuration,seconds));
  const leg=Math.min(phaseStops.length-2,Math.max(0,phaseStopSeconds.findLastIndex(t=>t<=elapsed)));
  const local=elapsed-phaseStopSeconds[leg],changingSlice=leg===archive.slice_change_leg;
  const moveSeconds=changingSlice?S.slice_move_seconds:S.move_seconds,u=ease(local/moveSeconds);
  const index=Math.round(phaseStops[leg]+(phaseStops[leg+1]-phaseStops[leg])*u);
  const boundaryIndex=Math.max(0,Math.min(boundaryArchive.slices.length-1,index-boundaryArchive.start));
  const boundarySlice=boundaryArchive.slices[boundaryIndex];
  return {index,example:cornellPhaseStates[index],leg,boundarySlice,changingSlice,dwelling:local>=moveSeconds};
}
export class CornellPhasePlayback{
  elapsed=0;playing=false;private last=0;private suspended=false;
  get frame(){return cornellPhaseState(this.elapsed);}
  get complete(){return this.elapsed>=cornellPhaseDuration;}
  enter(now:number){this.elapsed=0;this.playing=false;this.suspended=false;this.last=now;}
  finish(now:number){this.elapsed=cornellPhaseDuration;this.playing=false;this.suspended=false;this.last=now;}
  update(now:number){
    if(!this.playing)return;
    this.elapsed=Math.min(cornellPhaseDuration,this.elapsed+Math.max(0,now-this.last)/1000);
    this.last=now;if(this.complete)this.playing=false;
  }
  forward(now:number,reduced=false){
    this.update(now);this.suspended=false;
    if(this.complete)return 'advance';
    if(this.playing||reduced){
      this.elapsed=phaseStopSeconds.find(t=>t>this.elapsed)??cornellPhaseDuration;
      this.playing=false;
    }else{this.playing=true;this.last=now;}
    return 'hold';
  }
  back(now:number){
    this.update(now);this.playing=false;this.suspended=false;
    if(this.elapsed===0)return 'previous';
    this.elapsed=phaseStopSeconds.findLast(t=>t<this.elapsed)??0;this.last=now;
    return 'hold';
  }
  pause(now:number){this.update(now);this.suspended=this.playing;this.playing=false;}
  resume(now:number){if(this.suspended&&!this.complete){this.playing=true;this.last=now;}this.suspended=false;}
}
