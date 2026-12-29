import {ContactPlayback,contactStages} from './contact-playback';
import {drawContactScene,drawContactDistance} from './contact-renderer';

export function contactAnimation(slide:HTMLElement){
  const canvas=slide.querySelector<HTMLCanvasElement>('.contact-canvas')!;
  const plot=slide.querySelector<HTMLCanvasElement>('.contact-distance')!;
  const ctx=canvas.getContext('2d')!,plotCtx=plot.getContext('2d')!;
  const method=slide.querySelector<HTMLElement>('.contact-method')!;
  const status=slide.querySelector<HTMLElement>('.scene-stage')!;
  const activeSet=slide.querySelector<SVGElement>('.contact-active-set')!;
  const clock=new ContactPlayback();let raf=0;
  function paint(){
    const frame=clock.frame;
    ctx.setTransform(2,0,0,2,0,0);plotCtx.setTransform(2,0,0,2,0,0);
    drawContactScene(ctx,frame);drawContactDistance(plotCtx,frame);
    slide.dataset.contactStage=contactStages[clock.stage];
    slide.dataset.playback=clock.playing?'playing':frame.atContact?'contact-hold':clock.stage===2&&clock.complete?'complete':'held';
    // These public DOM attributes also expose the common physical clock to QA.
    canvas.dataset.time=plot.dataset.time=String(frame.time);
    canvas.dataset.introProgress=String(frame.introProgress);
    canvas.dataset.camera=String(frame.camera);
    canvas.dataset.actors=String(frame.actors);
    plot.dataset.distance=String(frame.distance);
    const scpView=frame.pathHandoff<1;
    method.textContent=scpView?'Sequential convex programming (SCP)':'Constrained encounter';
    status.textContent=scpView?'✓ Converged':'✓ Collision-free';
    method.style.opacity=status.style.opacity=String(scpView?1-frame.pathHandoff:frame.actors);
    activeSet.style.visibility=frame.nameContact?'visible':'hidden';
    activeSet.setAttribute('aria-hidden',String(!frame.nameContact));
    canvas.setAttribute('aria-label',clock.stage===0?'Final archived SCP trajectories, ready to replay the separate website solution.':`Constrained encounter. ${frame.atContact?'Frozen at minimum separation. ':''}${frame.nameContact?'Contact. ':''}Physical time ${frame.time.toFixed(6)} seconds.`);
    plot.setAttribute('aria-label',clock.stage===0?'Relative distance plot, ready to play.':`Relative distance ${frame.distance.toFixed(6)} meters at the same physical time ${frame.time.toFixed(6)} seconds.${frame.highlightContact?' Contact marked with a red point.':''}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  return {
    start(){clock.enter(performance.now(),!window.matchMedia('(prefers-reduced-motion: reduce)').matches);schedule();},
    reset(){clock.reset();schedule();},
    hold(){clock.select(2,performance.now());schedule();},
    forward(){const result=clock.forward(performance.now());
      if(window.matchMedia('(prefers-reduced-motion: reduce)').matches&&clock.playing)clock.select(clock.stage,performance.now());
      schedule();return result;},
    back(){const result=clock.back(performance.now());schedule();return result;},
    pause(){clock.pause(performance.now());schedule();},
  };
}
