import {TheoryPlayback,theoryStages,sideState,domainState,type TheoryKind} from './theory-playback';
import {drawTheory,theoryAnnotations} from './theory-renderer';
import {contactResultFor} from './theory-content.mjs';
import {constructionDescriptions} from './construction-content.mjs';
import {phaseState} from './phase-model';
import {transitionPanels} from './transition-model';
import {drawPhaseOverlay} from './phase-renderer';
export function theoryAnimation(slide:HTMLElement){
  const kind=slide.dataset.theoryKind as TheoryKind,clock=new TheoryPlayback(kind);
  const canvas=slide.querySelector<HTMLCanvasElement>('.theory-canvas')!,ctx=canvas.getContext('2d')!;
  const overlay=slide.querySelector<HTMLCanvasElement>('.phase-overlay')?.getContext('2d');
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-theory-label]'));
  const show=(el:HTMLElement|null,opacity:number)=>{if(el){el.style.opacity=String(opacity);el.style.visibility=opacity>0?'visible':'hidden';}};
  let raf=0;
  function paint(){
    const f=clock.frame;ctx.setTransform(2,0,0,2,0,0);drawTheory(ctx,f);
    const positions=theoryAnnotations(f);
    for(const el of labels){const p=positions[el.dataset.theoryLabel!];show(el,p?.opacity??0);if(p){el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;el.style.transform=`translate(${p.align==='center'?'-50%':p.align==='right'?'-100%':'0'},-50%)`;}}
    const stage=f.stage,e=f.eased;
    if(kind==='regimes')for(const image of slide.querySelectorAll<HTMLElement>('[data-phase-stage]')){
      const phase=phaseState(f),index=Number(image.dataset.phaseStage);
      const opacity=phase.snapshots.find(layer=>layer.index===index)?.opacity??0;
      show(image,opacity);image.setAttribute('aria-hidden',String(opacity===0||phase.snapshot>=2&&index!==phase.snapshot));
    }
    if(overlay){overlay.setTransform(2,0,0,2,0,0);drawPhaseOverlay(overlay,f);}
    show(slide.querySelector('.theory-contact-result'),contactResultFor(kind,stage)?e:0);
    if(kind==='domain')show(slide.querySelector('.theory-free-proposition'),domainState(f).propositionOpacity);
    if(kind==='side'){
      const state=sideState(f);
      show(slide.querySelector('.theory-proposition'),state.propositionOpacity);
      show(slide.querySelector('.theory-symmetry'),state.symmetryOpacity);
      show(slide.querySelector('.theory-costs'),state.costsOpacity);
      for(const key of ['near','far'] as const){const el=slide.querySelector(`[data-cost="${key}"]`);if(el)el.textContent=state.pair[key].cost.toFixed(0);}
    }
    slide.dataset.theoryStage=theoryStages[kind][stage];slide.dataset.playback=clock.playing?'playing':'held';
    const isTransition=kind==='transitions'||kind==='mergers';
    const panels=isTransition?transitionPanels(f):[];
    const geometryDetail='Full exclusion disk with a gray center dot and complete saved trajectory at a fixed, equal-axis scale.';
    const failureDetail=panels.filter(p=>p.opacity>0).map(p=>`${kind==='mergers'?'Row':'Column'} ${p.column+1}: ${p.mode}${p.transition?` ${p.transition}, outlined panel with monospace corner labels`:''}, ${p.status}. Sheet S_${p.sheet}. ${geometryDetail} Two corner connectors link the contact region to the distance plot ${kind==='mergers'?'on the right':'below'}. Trajectories and dashed endpoint loci are opaque. Family ${p.state.example.label}. ${p.state.feasible?'Feasible saved trajectory.':'Red curve portions violate clearance.'}`).join(' ');
    const detail=isTransition?failureDetail:kind==='construction'?constructionDescriptions[stage]:'';
    const phase=kind==='regimes'?phaseState(f):null;
    const selected=phase?.family?` Red box around ${phase.family} in the shared legend. ${phase.examples.map(({example:ex})=>`d0=${ex.d0.toFixed(3)}: endpoint (${ex.endpoint.map(v=>v.toFixed(3)).join(', ')}), with its matching trajectory from r0.`).join(' ')}`:'';
    const sheets=phase?.surfaces.length?` Sheets: ${phase.surfaces.join(', ')}.`:'';
    canvas.setAttribute('aria-label',`${kind}: ${theoryStages[kind][stage]}. ${detail}${selected}${sheets} ${clock.playing?'Playing.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    slide,
    start(){clock.enter(performance.now(),!reduced());schedule();},
    reset(){clock.select(0,performance.now());schedule();},
    hold(){clock.select(theoryStages[kind].length-1,performance.now());schedule();},
    forward(){const action=clock.forward(performance.now());if(reduced()&&clock.playing)clock.select(clock.cueEnd,performance.now());schedule();return action;},
    back(){const action=clock.back(performance.now());schedule();return action;},
    pause(){clock.pause(performance.now());schedule();},
  };
}
