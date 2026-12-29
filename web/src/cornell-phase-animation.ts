import theme from '../generated/theme.json';
import {CornellPhasePlayback,phaseTour} from './cornell-phase-model';
import {drawCornellPhase,cornellPhaseAnnotations,cornellFamilyPosition} from './cornell-phase-renderer';

export function cornellPhaseAnimation(slide:HTMLElement){
  const clock=new CornellPhasePlayback(),canvas=slide.querySelector<HTMLCanvasElement>('canvas')!,ctx=canvas.getContext('2d')!;
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-cornell-phase-label]'));
  const callout=slide.querySelector<HTMLElement>('.cornell-phase-callout')!,S=theme.CORNELL_PHASE;
  Object.assign(callout.style,{top:'0px',
    width:`${S.legend_callout_width}px`,height:`${S.legend_callout_height}px`,backgroundColor:S.active_fill});
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf=0;
  function paint(snap=false){
    ctx.setTransform(2,0,0,2,0,0);drawCornellPhase(ctx,clock.elapsed,false);
    const f=clock.frame,ex=f.example,positions=cornellPhaseAnnotations(ex);
    // Only the UI callout is interpolated; the saved trajectory remains exact.
    // CSS also continues this slide after a click holds the parameter clock.
    const {x,y}=cornellFamilyPosition(phaseTour.families.indexOf(ex.label));
    callout.style.transitionDuration=`${snap||reduced()?0:S.legend_slide_seconds}s`;
    callout.style.transform=`translate(${x-S.legend_callout_padding}px,${y-S.legend_callout_height/2}px)`;
    for(const label of labels){
      const key=label.dataset.cornellPhaseLabel! as keyof typeof positions,p=positions[key];
      label.style.left=`${p.x}px`;label.style.top=`${p.y}px`;label.style.fontSize=`${p.size}px`;
      label.style.transform=`translate(${p.align==='center'?'-50%':p.align==='right'?'-100%':'0'},-50%)${key==='vertical'?' rotate(-90deg)':''}`;
    }
    slide.dataset.playback=clock.playing?(f.dwelling?'dwelling':'playing'):'held';
    slide.dataset.phaseFamily=ex.label;slide.dataset.phaseSample=String(f.index);
    slide.dataset.phaseRadius=ex.d0.toFixed(3);
    canvas.setAttribute('aria-label',`Endpoint space. Contact families. Legend: red Contact; black Relative distance r(t). Phase regions mirror across rT2=0; only the upper trajectory is shown. d0=${ex.d0.toFixed(3)}. Region ${ex.label}. Initial point (${ex.d0.toFixed(3)}, 0), terminal point (${ex.endpoint.map(x=>x.toFixed(3)).join(', ')}). Complete saved trajectory visible. ${clock.playing?(f.dwelling?'Brief region pause.':'Endpoints moving.'):'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(snap=false){cancelAnimationFrame(raf);paint(snap);if(clock.playing)raf=requestAnimationFrame(tick);}
  return {slide,
    start(){const now=performance.now();clock.enter(now);if(!reduced())clock.forward(now);schedule(true);},
    reset(){clock.enter(performance.now());schedule(true);},
    hold(){clock.finish(performance.now());schedule(true);},
    forward(){const action=clock.forward(performance.now(),reduced());schedule();return action;},
    back(){const action=clock.back(performance.now());schedule();return action;},
    pause(){clock.pause(performance.now());schedule();},
    resume(){clock.resume(performance.now());schedule();},
  };
}
