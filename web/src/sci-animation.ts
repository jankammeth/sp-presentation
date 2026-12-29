import {SciPlayback,sciStages,insertionView,type SciKind} from './sci-playback';
import {drawSci,sciAnnotations} from './sci-renderer';
import {arc} from './sci-model';
import {fleetCouplingAnimation} from './fleet-coupling-animation';
import {insertionFlowAnimation} from './insertion-flow-animation';
export function sciAnimation(slide:HTMLElement){
  if(slide.dataset.sciKind==='coupling')return fleetCouplingAnimation(slide);
  if(slide.dataset.sciKind==='insertion')return insertionFlowAnimation(slide);
  const kind=slide.dataset.sciKind as SciKind,clock=new SciPlayback(kind);
  const canvas=slide.querySelector<HTMLCanvasElement>('.sci-canvas')!,ctx=canvas.getContext('2d')!;
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-sci-label]'));
  const controls=slide.querySelector<HTMLElement>('.sci-tolerances');
  let raf=0;
  function paint(){
    const f=clock.frame;ctx.setTransform(2,0,0,2,0,0);drawSci(ctx,f);
    const positions=sciAnnotations(f);
    for(const el of labels){const p=positions[el.dataset.sciLabel!];el.style.visibility=p?.opacity?'visible':'hidden';el.style.opacity=String(p?.opacity??0);if(p){el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;el.style.transform=`translate(${p.align==='center'?'-50%':p.align==='right'?'-100%':'0'},-50%)`;}}
    if(controls){controls.hidden=false;controls.style.setProperty('--selected-tolerance',String(f.setting));controls.querySelectorAll<HTMLElement>('button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===f.setting)));}
    slide.dataset.sciStage=sciStages[kind][f.stage];slide.dataset.playback=clock.playing?'playing':'held';
    if(kind==='arc'){slide.dataset.tolerance=String(arc.settings[f.setting].tolerance);slide.dataset.plotScale=String(f.plotScale);}
    if(kind==='insertion'){const v=insertionView(f);slide.dataset.physicalTime=v.time===null?'':String(v.time);slide.dataset.solution=String(v.index);}
    const description=kind==='arc'?'isolated-contacts':sciStages[kind][f.stage];
    canvas.setAttribute('aria-label',`${kind}: ${description}. ${kind==='arc'?`${arc.settings[f.setting].contacts.length} recorded contacts. A curved bracket connects the contact arc to its separation-error detail. The negative tolerance line stays at a fixed height, with muted red below it. `:''}${clock.playing?'Playing.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  controls?.querySelectorAll<HTMLElement>('button').forEach((button,i)=>button.addEventListener('click',event=>{event.stopPropagation();clock.chooseSetting(i,performance.now());schedule();}));
  return {
    slide,
    start(){const now=performance.now();clock.select(0,now,kind==='arc');if(window.matchMedia('(prefers-reduced-motion: reduce)').matches&&clock.playing)clock.finish(now);schedule();},
    reset(){clock.select(0,performance.now());schedule();},
    hold(){clock.select(sciStages[kind].length-1,performance.now());schedule();},
    forward(){const result=clock.forward(performance.now());if(window.matchMedia('(prefers-reduced-motion: reduce)').matches&&clock.playing)clock.finish(performance.now());schedule();return result;},
    back(){const result=clock.back(performance.now());schedule();return result;},
    pause(){clock.pause(performance.now());schedule();},
  };
}
