import {NormalizationPlayback,normalizationStages,normalizationSummaryOpacity} from './normalization-playback';
import {drawNormalization,normalizationAnnotations} from './normalization-renderer';
export function normalizationAnimation(slide:HTMLElement){
  const canvas=slide.querySelector<HTMLCanvasElement>('.normalization-canvas')!,ctx=canvas.getContext('2d')!;
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-normalization-label]'));
  const summary=slide.querySelector<HTMLElement>('.normalization-summary')!;
  const steps=Array.from(summary.querySelectorAll<HTMLElement>('[data-normalization-step]'));
  const takeaway=summary.querySelector<HTMLElement>('.normalization-takeaway')!;
  function show(element:HTMLElement,opacity:number){element.style.opacity=String(opacity);element.style.visibility=opacity>0?'visible':'hidden';}
  const clock=new NormalizationPlayback();let raf=0;
  function paint(){
    const frame=clock.frame;ctx.setTransform(2,0,0,2,0,0);drawNormalization(ctx,frame);
    const positions=normalizationAnnotations(frame);
    for(const el of labels){
      const p=positions[el.dataset.normalizationLabel!];
      el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;
      el.style.transform=`translate(${p.align==='middle'?'-50%':p.align==='end'?'-100%':'0'},-50%)`;
      el.style.opacity=String(p.opacity);el.style.visibility=p.opacity>0?'visible':'hidden';
    }
    const summaryOpacity=normalizationSummaryOpacity(frame);
    show(summary,summaryOpacity.title);
    steps.forEach((step,i)=>show(step,summaryOpacity.steps[i]));
    show(takeaway,summaryOpacity.takeaway);
    slide.dataset.normalizationStage=normalizationStages[clock.stage];slide.dataset.playback=clock.playing?'playing':'held';
    canvas.setAttribute('aria-label',`${normalizationStages[clock.stage]}. The same archived relative curve under a coordinate change. Filled initial endpoint and open final endpoint. ${frame.length===1?'Unit exclusion disk. ':''}${frame.time===1?'Time interval zero to one. ':''}${frame.rotation===1?'Initial endpoint on the positive horizontal axis; final endpoint in the upper half-plane. ':''}${frame.reflectionCue>0?'A faint mirrored curve below the axis and endpoint sign labels illustrate reflection to a nonnegative final second coordinate.':''}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    start(){clock.enter(performance.now(),!reduced());schedule();},reset(){clock.reset();schedule();},
    hold(){clock.select(normalizationStages.length-1,performance.now());schedule();},
    forward(){const action=clock.forward(performance.now());if(reduced()&&clock.playing)clock.select(clock.cueEnd,performance.now());schedule();return action;},
    back(){const action=clock.back(performance.now());schedule();return action;},
    pause(){clock.pause(performance.now());schedule();},
  };
}
