import theme from '../generated/theme.json';
import {smooth,clamp} from './model';
import {pairAt,initial,safeEnd,blockedEnd,lerp,chordDistance,type Point} from './theory-model';
import {normalizedEndpoints} from './normalization-model';
import {phaseStages} from './phase-model';
import {transitionStages,mergerStages} from './transition-model';
export const theoryStages={
  domain:['free-motion','blocked-data'],
  side:['two-routes','proposition','symmetry','upper'],
  cubic:['selected-trajectory','free-segment','local-variation','stationarity','cubic'],
  laws:['cubic-pieces','tangency','acceleration','jerk-jump','two-robots','boundary-arc','finite-contact-pattern'],
  construction:['piece-equations','junction-conditions'],
  invariants:['boundary-arc','rotate-encounter','angular-to-contact','angular-through-contact','generalized-energy','arc-invariants'],
  transitions:transitionStages,
  mergers:mergerStages,
  catalogue:['free-family','point-families','arc-families','catalogue-theorem'],
  proof:['eight-families','clearance','three-contact-lemma','four-contact-hypothesis','first-triple','contradiction','arc-restrictions','complete-catalogue'],
  regimes:phaseStages,
};
export type TheoryKind=keyof typeof theoryStages;
export const durations={...theme.CONTACT_THEORY.durations,...theme.CONTACT_CATALOGUE.durations};
export type TheoryFrame={kind:TheoryKind;stage:number;progress:number;eased:number};
export function theoryFrame(kind:TheoryKind,stage:number,progress=1):TheoryFrame{return {kind,stage,progress:clamp(progress),eased:smooth(progress)};}
/** Change endpoint data only after removing the old solution, then reveal the
 * whole free chord. There is no trajectory playback or intermediate solution morph.
 */
export function domainState(f:TheoryFrame){
  const S=theme.CONTACT_THEORY;
  const elapsed=f.progress*durations.domain[0],moveStart=S.free_fade_seconds;
  const moveEnd=moveStart+S.free_endpoint_seconds,resultStart=moveEnd+S.free_chord_seconds;
  const move=smooth((elapsed-moveStart)/S.free_endpoint_seconds);
  const source=normalizedEndpoints.final;
  const angle=(1-move)*Math.atan2(source[1],source[0])+move*Math.atan2(safeEnd[1],safeEnd[0]);
  const radius=(1-move)*Math.hypot(...source)+move*Math.hypot(...safeEnd);
  const a:Point=f.stage===0?lerp(normalizedEndpoints.initial,initial,move):initial;
  const b:Point=f.stage===0?(move===1?safeEnd:[radius*Math.cos(angle),radius*Math.sin(angle)]):lerp(safeEnd,blockedEnd,f.eased);
  return {a,b,distance:chordDistance(a,b).distance,
    trajectoryOpacity:f.stage===0?1-smooth(elapsed/S.free_fade_seconds):0,
    chordOpacity:f.stage===0?smooth((elapsed-moveEnd)/S.free_chord_seconds):1,
    textOpacity:f.stage===0?smooth((elapsed-moveEnd)/S.free_result_seconds):1,
    propositionOpacity:f.stage===0?smooth((elapsed-resultStart)/S.free_result_seconds):1,
  };
}
/** One archived pair drives the routes, numeric costs and bars at every hold. */
export function sideState(f:TheoryFrame){
  const pair=pairAt(f.stage<2?0:f.stage===2?f.eased:1),symmetric=pair===pairAt(1);
  const calloutStart=theme.CONTACT_THEORY.symmetry_callout_start;
  return {
    pair,
    symmetric,
    costsOpacity:f.stage===0?f.eased:1,
    propositionOpacity:f.stage===1?f.eased:0,
    // Introduce the limiting symmetric case only in the final part of the move.
    symmetryOpacity:f.stage===2?smooth((f.progress-calloutStart)/(1-calloutStart)):f.stage>2?1:0,
  };
}
export class TheoryPlayback{
  stage=0;elapsed=0;playing=false;private last=0;
  constructor(public kind:TheoryKind){this.select(0,0);}
  get duration(){return durations[this.kind][this.stage];}
  get complete(){return this.elapsed>=this.duration;}
  get cueEnd(){
    if(this.kind==='side'&&this.stage===2)return 3;
    return this.stage;
  }
  get frame(){return theoryFrame(this.kind,this.stage,this.duration?this.elapsed/this.duration:1);}
  select(stage:number,now:number,animate=false){this.stage=Math.max(0,Math.min(theoryStages[this.kind].length-1,stage));this.last=now;this.elapsed=animate?0:this.duration;this.playing=animate&&this.duration>0;}
  enter(now:number,animate=true){this.select(0,now,(this.kind==='domain'||this.kind==='side')&&animate);}
  update(now:number){
    if(!this.playing)return;
    this.elapsed+=Math.max(0,now-this.last)/1000;this.last=now;
    // Continue internal phases automatically, then hold at the end of the cue.
    while(this.stage<this.cueEnd&&this.elapsed>=this.duration){this.elapsed-=this.duration;this.stage++;}
    if(this.complete){this.elapsed=this.duration;this.playing=false;}
  }
  pause(now:number){this.update(now);this.playing=false;}
  forward(now:number){if(this.stage<this.cueEnd||!this.complete){this.select(this.cueEnd,now);return 'hold';}if(this.stage===theoryStages[this.kind].length-1)return 'advance';this.select(this.stage+1,now,true);return 'hold';}
  back(now:number){
    if(this.stage===0)return 'previous';
    const previous=this.kind==='side'&&this.stage===3?1:this.stage-1;
    this.select(previous,now);return 'hold';
  }
}
