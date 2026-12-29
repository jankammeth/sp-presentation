import {TrackingPlayback,trackingElapsed} from './tracking-playback';
import {drawTracking,trackingLayout} from './tracking-renderer';

export function trackingAnimation(slide:HTMLElement){
  const example=slide.querySelector<HTMLElement>('.tracking-example')!;
  const spatial=example.querySelector<HTMLCanvasElement>('.tracking-path-canvas')!;
  const error=example.querySelector<HTMLCanvasElement>('.tracking-error-canvas')!;
  const ratio=2;
  for(const [canvas,plot] of [[spatial,trackingLayout.spatial],[error,trackingLayout.error]] as const){
    canvas.width=plot.width*ratio;canvas.height=plot.height*ratio;
  }
  const spatialCtx=spatial.getContext('2d')!,errorCtx=error.getContext('2d')!;
  const clock=new TrackingPlayback();
  let raf=0;
  function paint(){
    spatialCtx.setTransform(ratio,0,0,ratio,0,0);errorCtx.setTransform(ratio,0,0,ratio,0,0);
    drawTracking(spatialCtx,errorCtx,clock.time);
    example.dataset.time=String(clock.time);
    example.dataset.elapsed=String(trackingElapsed(clock.time));
    example.dataset.complete=String(clock.complete);
    example.dataset.playback=clock.playing?'playing':clock.complete?'complete':'paused';
    spatial.setAttribute('aria-label',`Recorded execution paths at ${trackingElapsed(clock.time).toFixed(2)} seconds elapsed.`);
    error.setAttribute('aria-label',`Recorded position errors through ${trackingElapsed(clock.time).toFixed(2)} seconds elapsed.`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  return {
    start(){example.dataset.active='true';clock.reset();clock.resume(performance.now());schedule();},
    reset(){example.dataset.active='false';clock.reset();schedule();},
    hold(){example.dataset.active='true';clock.hold();schedule();},
    pause(){clock.pause(performance.now());schedule();},
    forward(){const action=clock.forward();schedule();return action;},
  };
}
