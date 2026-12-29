/** Selected saved trajectories at the exact radius of each paired phase section. */
import archive from '../../assets/phase-figures/trajectories.json';
import theme from '../generated/theme.json';
import {clamp,smooth} from './model';
import {families,type Example} from './catalogue-model';
import type {TheoryFrame} from './theory-playback';

export type PhaseExample=Example&{panel:number};
export const phaseExamples=archive.examples as Record<string,PhaseExample>;
export const phaseStages=['empty-overview','surface-reveal','regime-tour'];
export const phaseSurfaceDuration=theme.PHASE_FIGURES.surface_labels.length*theme.PHASE_FIGURES.surface_step_seconds;
export const phaseTourDuration=families.length*(theme.PHASE_FIGURES.draw_seconds+theme.PHASE_FIGURES.hold_seconds);
export function phaseState(f:TheoryFrame){
  const S=theme.PHASE_FIGURES,seconds=clamp(f.progress)*phaseTourDuration;
  const step=S.draw_seconds+S.hold_seconds,index=Math.min(families.length-1,Math.floor(seconds/step));
  const overview=f.stage<phaseStages.indexOf('regime-tour');
  const family=overview?null:families[index];
  const fraction=clamp((seconds-index*step)/S.draw_seconds);
  // One presenter cue visits the shared legend left to right; each exact path
  // draws on its normalized physical clock, then holds before the next family.
  // The first click starts the entire sequence; entry remains an empty hold.
  const surfaceSeconds=clamp(f.progress)*phaseSurfaceDuration;
  const surfaceIndex=Math.min(S.surface_labels.length-1,Math.floor(surfaceSeconds/S.surface_step_seconds));
  const surfaceOpacity=f.stage===0?1:smooth((surfaceSeconds-surfaceIndex*S.surface_step_seconds)/S.surface_fade_seconds);
  const snapshot=overview?(f.stage===0?2:3+surfaceIndex):0;
  // Fade between fixed-camera cumulative snapshots. Only sheet visibility changes;
  // the archived geometry and all already-visible surfaces remain fixed.
  const snapshots=overview?
    [...(surfaceOpacity<1?[{index:snapshot-1,opacity:1}]:[]),{index:snapshot,opacity:surfaceOpacity}]:
    [{index:0,opacity:1},{index:1,opacity:1}];
  return {snapshot,snapshots,family,
    surfaces:f.stage===1?S.surface_labels.slice(0,surfaceIndex+1):[],
    examples:Object.values(phaseExamples).filter(ex=>ex.label===family)
      .map(example=>({example,time:fraction*example.duration}))};
}
