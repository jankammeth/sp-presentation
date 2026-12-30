import {ObstaclePlayback,obstacleCues} from './obstacle-playback';
import {campusMedia,drawCampusFrame} from './campus-media';
import {drawObstacles} from './obstacle-renderer';
import {cornellObstacleCover} from './cornell-obstacle-cover';
import {cornellBoundActive} from './cornell-corridor-model';
import {cornellObstacleAnnotations} from './cornell-corridor-renderer';
import theme from '../generated/theme.json';
export function obstacleAnimation(slide:HTMLElement){
  const denseCover=slide.dataset.obstacleCover==='dense';
  const clock=new ObstaclePlayback(denseCover),canvas=slide.querySelector<HTMLCanvasElement>('canvas')!,ctx=canvas.getContext('2d')!;let raf=0;
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-cornell-obstacle-label]'));
  const ratio=denseCover?theme.CORNELL_OBSTACLES.scene_pixel_ratio:2;
  canvas.width=1600*ratio;canvas.height=900*ratio;
  const replay=campusMedia(slide,
    (progress,video)=>{clock.sample(performance.now(),progress);paint(video);},
    ()=>{clock.select(2,performance.now());schedule();},
    ()=>{clock.sample(performance.now(),clock.frame.progress);schedule();});
  function paint(video?:HTMLVideoElement){
    const f=clock.frame,start=performance.now();ctx.setTransform(ratio,0,0,ratio,0,0);
    if(video){
      drawCampusFrame(ctx,video,f.time);
      slide.dataset.coverRenderer='replay';
    }else slide.dataset.coverRenderer=drawObstacles(ctx,f,denseCover);
    slide.dataset.renderMs=(performance.now()-start).toFixed(2);
    if(f.cue===1)replay.prepare(performance.now()-start);
    slide.dataset.obstacleCue=obstacleCues[f.cue];slide.dataset.physicalTime=String(f.time);slide.dataset.cameraProgress=String(f.cameraProgress);slide.dataset.playback=clock.playing?'playing':'held';
    if(denseCover){
      slide.dataset.activeBounds=JSON.stringify(cornellBoundActive(f.time));
      const positions=cornellObstacleAnnotations(f.time,f.cue>0);
      for(const el of labels){const p=positions[el.dataset.cornellObstacleLabel!]!;el.style.visibility=p.opacity?'visible':'hidden';el.style.opacity=String(p.opacity);el.style.color=p.color;el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;el.style.transform=`translate(${p.align==='left'?'0':p.align==='right'?'-100%':'-50%'},-50%)`;}

      const state=clock.playing?'Playing with the website camera orbit.':f.cue===1?'Presenter hold. Click to start the 22-drone flight.':f.time===8?'Flight complete. Presenter hold.':'Flight paused.';
      canvas.setAttribute('aria-label',f.cue===0?'Seven campus buildings, including a tower with a low wing. Presenter hold. Click to reveal the obstacle spheres, 22 drones, routes and velocity and acceleration plots.':`${obstacleCues[f.cue]}. Twenty-two drones and ${cornellObstacleCover.spheres.length} obstacle spheres. The green robot flies around the tower with velocity and acceleration plots synchronized at physical time ${f.time.toFixed(3)} seconds. ${state}`);
    }else canvas.setAttribute('aria-label',`${obstacleCues[f.cue]}. Four robots around the glass tower and its low wing. Physical time ${f.time.toFixed(3)} seconds. ${clock.playing?'Playing with the website camera orbit.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){
    cancelAnimationFrame(raf);
    if(clock.playing&&clock.cue===2&&replay.play()){
      slide.dataset.obstacleCue=obstacleCues[2];slide.dataset.playback='playing';
      return;
    }
    replay.stop(clock.cue!==2);
    paint();
    if(clock.playing)raf=requestAnimationFrame(tick);
  }
  paint();return {slide,
    start(){clock.enter(performance.now());if(clock.playing&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)clock.select(clock.cue,performance.now());if(document.hidden)clock.pause(performance.now());schedule();},reset(){cancelAnimationFrame(raf);replay.stop(true);clock.select(0,performance.now());},
    hold(){clock.select(2,performance.now());schedule();},
    forward(){const result=clock.forward(performance.now());if(window.matchMedia('(prefers-reduced-motion: reduce)').matches&&clock.playing)clock.select(clock.cue,performance.now());if(document.hidden)clock.pause(performance.now());schedule();return result;},
    back(){const result=clock.back(performance.now());schedule();return result;},
    pause(){clock.pause(performance.now(),replay.active);schedule();},resume(){if(document.hidden)return;clock.resume(performance.now());schedule();},
  };
}
