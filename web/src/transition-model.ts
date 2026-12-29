/** Feasible saved continuations. Endpoint-data animation is not flight time. */
import archive from '../../assets/contact-transitions/sequences.json';
import theme from '../generated/theme.json';
import {jet,support,type Example} from './catalogue-model';
import {clamp,smooth} from './model';
import {transitionCases,transitionColumns} from './transition-content.mjs';
import type {TheoryFrame} from './theory-playback';
export type TransitionState={example:Example;feasible:boolean;minimum_squared_clearance:number};
export const sequences=archive.sequences as Record<string,TransitionState[]>;
export const transitionStages=['grazing-start','grazing-resolution',
  'osculation-split-resolution','osculation-arc-resolution'];
export const mergerStages=['mergers-start','mergers-resolution'];
const S=theme.CONTACT_TRANSITIONS;
export function transitionDistance(ex:Example,time:number){return Math.hypot(...jet(ex,time));}
export function transitionFocus(ex:Example){
  const active=support(ex),first=active.atoms[0]??active.arcs[0]?.[0]??.5;
  const last=active.atoms.at(-1)??active.arcs.at(-1)?.[1]??.5;
  const t=ex.label.includes('A')?(active.arcs[0][0]+active.arcs[0][1])/2:(first+last)/2;
  return jet(ex,t);
}
/** Fixed disk views and attached contact-distance plots. */
export function transitionPanels(f:TheoryFrame){
  const kind=f.kind==='mergers'?'mergers':'transitions';
  const introSeconds=S.comparison.intro_seconds;
  const duration=theme.CONTACT_CATALOGUE.durations[kind][f.stage],elapsed=f.progress*duration;
  return transitionColumns[kind].map((id:string,column:number)=>{
    const spec=transitionCases[id as keyof typeof transitionCases];
    const failure='failure' in spec?spec.failure:undefined;
    const start=kind==='mergers'?1:column+1,end=start;
    const waiting=f.stage<start,complete=f.stage>end||f.stage===end&&f.progress===1;
    const visible=kind==='mergers'||column===0||!waiting;
    const opacity=visible?1:0;
    const intro=waiting?0:kind==='mergers'&&f.stage===start?clamp(elapsed/introSeconds):1;
    const zoom=1;
    const sequence=sequences[spec.resolved];
    const motion=kind==='transitions'?f.progress/S.replay_motion_end:
      (elapsed-introSeconds)/((duration-introSeconds)*S.motion_end);
    const progress=waiting?0:complete?1:smooth(motion);
    const index=Math.round(progress*(sequence.length-1));
    const window=S.windows[id as keyof typeof S.windows];
    // Preserve the established camera anchor; reference candidates are never drawn.
    const reference=sequences[failure??spec.resolved];
    const focus=transitionFocus(reference[id==='grazing'?reference.length-1:0].example);
    const rotation=S.comparison.rotation_degrees[id as keyof typeof S.comparison.rotation_degrees]??0;
    return {id,column,mode:spec.mode,transition:'transition' in spec?spec.transition:undefined,
      sheet:spec.sheet,sequence,index,state:sequence[index],
      visible,opacity,intro,zoom,
      from:window[0],to:window[1],lo:-window[2],hi:window[3],
      targetWindow:window,
      angle:Math.PI/2-Math.atan2(focus[1],focus[0])+rotation*Math.PI/180,
      status:waiting?'waiting':complete?'complete':intro<1?'introducing':'active'};
  });
}
