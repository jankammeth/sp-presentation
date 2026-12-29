import theme from '../generated/theme.json';
import {RoadmapPlayback,roadmapStages} from './roadmap-playback';

export function roadmapAnimation(slide:HTMLElement){
  const R=theme.ROADMAP,clock=new RoadmapPlayback(R.cameras,R.move_seconds);
  const world=slide.querySelector<HTMLElement>('.roadmap-world')!;
  const stops=Array.from(slide.querySelectorAll<HTMLElement>('[data-roadmap-stop]'));
  const waypoints=Array.from(slide.querySelectorAll<SVGElement>('[data-roadmap-waypoint]'));
  const reference=slide.querySelector<HTMLElement>('.roadmap-reference')!;
  const routes=Array.from(slide.querySelectorAll<SVGPathElement>('[data-roadmap-route]')).map(path=>({path,length:path.getTotalLength()}));
  let raf=0;
  const reveal=(u:number,start=R.reveal_start)=>Math.min(1,Math.max(0,(u-start)/(1-start)));
  function paint(){
    const {camera,levels}=clock.frame;
    world.style.transform=`translate(${-camera[0]}px,${-camera[1]}px)`;
    for(const {path,length} of routes){
      const stage=Number(path.dataset.roadmapRoute),amount=levels[stage];
      path.style.strokeDasharray=String(length);path.style.strokeDashoffset=String(length*(1-amount));
      path.style.opacity=String(amount>0?(stage===2?1-levels[3]:1):0);
    }
    for(const stop of stops){
      const stage=Number(stop.dataset.roadmapStop);
      let opacity=reveal(levels[stage],stop.classList.contains('roadmap-venice')?.72:R.reveal_start);
      if(stage<3)opacity*=1-levels[stage+1];
      stop.style.opacity=String(opacity);stop.style.visibility=opacity>0?'visible':'hidden';
      stop.setAttribute('aria-hidden',String(opacity===0));
    }
    for(const node of waypoints){
      const stage=Number(node.dataset.roadmapWaypoint);
      node.style.opacity=String(reveal(levels[stage],.85)*(stage===2?1-levels[3]:1));
    }
    const citation=reveal(levels[2])*(1-levels[3]);
    reference.style.opacity=String(citation);reference.style.visibility=citation>0?'visible':'hidden';
    slide.dataset.roadmapStage=roadmapStages[clock.stage];slide.dataset.playback=clock.playing?'playing':'held';
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Make an unvisited slide available to presenter thumbnails without playback.
  paint();
  return {
    start(){clock.reset();schedule();},
    reset(){clock.reset();schedule();},
    hold(){clock.select(roadmapStages.length-1);schedule();},
    forward(){const action=clock.forward(performance.now(),!reduced());schedule();return action;},
    back(){const action=clock.back();schedule();return action;},
    pause(){clock.pause();schedule();},
  };
}
