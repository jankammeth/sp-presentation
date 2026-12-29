import theme from '../generated/theme.json';
import {drawEncounterFrame} from './template-still';
import {CollisionPlayback,collisionFrame} from './collision-playback';
import {scene,position} from './model';
import {closestPair} from '../vendor/website-math';

/** One moving website encounter in the existing master's left column. */
export function objectiveEncounter(slide:HTMLElement) {
  const canvas=slide.querySelector<HTMLCanvasElement>('.collision-scene canvas')!;
  const figure=canvas.parentElement!;
  const clock=new CollisionPlayback();
  const width=theme.SLIDE.width,height=theme.SLIDE.height;
  const ratio=2;
  canvas.width=width*ratio;canvas.height=height*ratio;
  const ctx=canvas.getContext('2d')!;
  let raf=0,startTimer=0;
  function cancelStart(){window.clearTimeout(startTimer);startTimer=0;}
  function paint(){
    const frame=collisionFrame(clock.elapsed);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    drawEncounterFrame(ctx,frame);
    const colliding=closestPair(scene.free!.map(robot=>position(robot,frame.time))).distance<scene.separation;
    figure.dataset.playback=clock.playing?'playing':clock.complete?'collision-hold':'paused';
    figure.dataset.time=String(frame.time);
    canvas.setAttribute('aria-label',`Unconstrained two-robot encounter. ${colliding?'Colliding. ':''}${clock.playing?'Playing':clock.complete?'Held at collision':'Paused'}. Physical time ${frame.time.toFixed(3)} seconds.`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  return {
    start(delay=0){
      cancelStart();clock.reset();schedule();
      if(delay)startTimer=window.setTimeout(()=>{startTimer=0;clock.resume(performance.now());schedule();},delay);
      else {clock.resume(performance.now());schedule();}
    },
    reset(){cancelStart();clock.reset();schedule();},
    hold(){cancelStart();clock.hold();schedule();},
    pause(){cancelStart();clock.pause(performance.now());schedule();},
    forward(){cancelStart();const action=clock.forward();schedule();return action;},
  };
}
