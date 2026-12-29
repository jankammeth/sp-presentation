import theme from '../generated/theme.json';
import {archive} from './title-model';
import {drawScene,sprite} from './title-renderer';
import {TitlePlayback} from './title-playback';

export function titleAnimation(slide:HTMLElement){
  const C=theme.TITLE_SLIDE.scene,P=theme.TITLE_SLIDE.playback;
  const clock=new TitlePlayback(archive.duration,P.leg_seconds,P.endpoint_hold_seconds);
  const canvas=slide.querySelector<HTMLCanvasElement>('.title-scene')!;
  const ratio=Math.min(devicePixelRatio||1,2),ctx=canvas.getContext('2d')!;
  canvas.width=theme.SLIDE.width*ratio;canvas.height=theme.SLIDE.height*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  const sprites=theme.ROBOT_COLORS.slice(0,2).map(color=>sprite(document.createElement('canvas'),color));
  let raf=0;
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(){
    drawScene(ctx,clock.time,sprites,clock.history(C.trail_seconds*P.leg_seconds/archive.duration,C.trail_samples));
    slide.dataset.titleTime=clock.time.toFixed(3);
    slide.dataset.titleCycle=String(clock.cycle);
  }
  function tick(now:number){clock.update(now);paint();raf=requestAnimationFrame(tick);}
  function pause(){cancelAnimationFrame(raf);raf=0;clock.pause(performance.now());slide.dataset.titlePlayback='paused';}
  function resume(){
    if(raf||document.hidden)return;
    if(reduced()){
      drawScene(ctx,C.physical_time,sprites);slide.dataset.titlePlayback='reduced-motion';return;
    }
    clock.resume(performance.now());slide.dataset.titlePlayback='playing';raf=requestAnimationFrame(tick);
  }
  paint();
  return {start(){pause();clock.reset();paint();resume();},pause,resume};
}
