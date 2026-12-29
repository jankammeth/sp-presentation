import {BoundsPlayback,boundsCues} from './bounds-playback';
import {drawBounds,boundsAnnotations} from './bounds-renderer';
export function boundsAnimation(slide:HTMLElement){
  const clock=new BoundsPlayback(),canvas=slide.querySelector<HTMLCanvasElement>('canvas')!,ctx=canvas.getContext('2d')!;
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-bounds-label]'));let raf=0;
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(){
    const f=clock.frame;ctx.setTransform(2,0,0,2,0,0);drawBounds(ctx,f);
    const positions=boundsAnnotations(f);
    for(const el of labels){const p=positions[el.dataset.boundsLabel!]!;el.style.visibility=p.opacity?'visible':'hidden';el.style.opacity=String(p.opacity);el.style.color=p.color;el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;el.style.transform=`translate(${p.align==='left'?'0':p.align==='right'?'-100%':'-50%'},-50%)`;}
    slide.dataset.boundsCue=boundsCues[f.cue];slide.dataset.physicalTime=String(f.time);slide.dataset.playback=clock.playing?'playing':'held';slide.dataset.activeBounds=f.active.map((a,i)=>a?['position','velocity','acceleration'][i]:'').filter(Boolean).join(',');slide.dataset.accepted=String(f.accepted);
    canvas.setAttribute('aria-label',`${boundsCues[f.cue]}. ${f.problemOpacity?'Continuous-time. Optimization problem. ':''}${f.problemOpacity*f.boundsOpacity?'Box constraints: position, velocity and acceleration. ':''}Five robots in the saved corridor example. Physical time ${f.time.toFixed(3)}. ${f.cue===1?`Blue robot at bounds: ${slide.dataset.activeBounds||'none'}. All three plot cursors use this time. Shaded outer regions mark the componentwise limits; red intervals mark active bounds.`:''} ${f.accepted?'Archived bounds and separation check passed. ':''}${clock.playing?'Playing.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  paint();
  return {slide,
    start(){clock.enter(performance.now());schedule();},
    reset(){cancelAnimationFrame(raf);clock.select(0,performance.now());},
    hold(){clock.select(boundsCues.length-1,performance.now());schedule();},
    forward(){const result=clock.forward(performance.now());if(reduced()&&clock.playing)clock.select(clock.cue,performance.now());if(document.hidden)clock.pause(performance.now());schedule();return result;},
    back(){const result=clock.back(performance.now());schedule();return result;},
    pause(){clock.pause(performance.now());schedule();},
    resume(){if(document.hidden)return;clock.resume(performance.now());schedule();},
  };
}
