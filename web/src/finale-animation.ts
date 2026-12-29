import theme from '../generated/theme.json';
import {scalingDescriptions} from './contact-scaling-model';
import {FinalePlayback,physicalTime,type FinaleKind} from './finale-playback';
import {drawFinale} from './finale-renderer';
import {cornellSpeedupLabel} from './helix-scaling-renderer';
import {sprite} from './title-renderer';
import {largeFleetMedia} from './large-fleet-media';
import scalingMath from '../generated/contact-scaling-labels.json';
export function finaleAnimation(slide:HTMLElement){
  const timeOnly=slide.dataset.scalingTimeOnly==='true';
  const kind=slide.dataset.finaleKind as FinaleKind,clock=new FinalePlayback(kind,timeOnly);
  const canvas=slide.querySelector<HTMLCanvasElement>('.finale-canvas')!,ctx=canvas.getContext('2d')!;
  const sprites=kind==='spatial'?theme.ROBOT_COLORS.slice(0,2).map(c=>sprite(document.createElement('canvas'),c)):[];
  const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;
  layer.getContext('2d')!.setTransform(2,0,0,2,0,0);
  const scalingLabels:Record<string,HTMLImageElement>={};
  const media=largeFleetMedia(slide),resources={sprites,layer,largeFrame:()=>media.frame(),scalingLabels,timeOnly};
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf=0,active=false,paintCount=0;
  const paintTimes:number[]=[];
  function paint(){
    const began=performance.now();
    ctx.setTransform(2,0,0,2,0,0);drawFinale(ctx,clock.frame,resources);
    slide.dataset.finaleStage=clock.stages[clock.stage];slide.dataset.playback=clock.playing||clock.fleetPlaying?'playing':'held';
    const large=kind==='spatial'&&clock.stage>=7;
    slide.dataset.physicalTime=(large?media.time:physicalTime(clock.frame))?.toFixed(6)??'';
    if(large){
      slide.dataset.largeFleetPlayback=media.playing?'playing':'paused';
      paintTimes.push(performance.now()-began);if(paintTimes.length>180)paintTimes.shift();
      if(++paintCount%30===0){
        const sorted=[...paintTimes].sort((a,b)=>a-b);
        slide.dataset.paintP95Ms=sorted[Math.floor(sorted.length*.95)].toFixed(2);
        const quality=media.diagnostics();
        slide.dataset.videoFrames=String(quality.frames);slide.dataset.videoDropped=String(quality.dropped);
      }
    }
    const description=large?'100,000 saved robot trajectories, pre-rendered as points. Scaling callouts for 1,000 and 1,000,000 robots are visible.':`${kind}: ${clock.stages[clock.stage]}.`;
    const comparison=timeOnly&&clock.stage>=8?`N=20: ${cornellSpeedupLabel} for SCI relative to SCP, shown by a vertical double arrow. `:'';
    canvas.setAttribute('aria-label',`${kind==='evidence'?scalingDescriptions[clock.stage]:description} ${timeOnly?'Computation time in seconds versus fleet size N, both logarithmic. ':''}${comparison}${clock.playing||clock.fleetPlaying?'Playing.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing||clock.fleetPlaying)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);media.sync(clock.stage,active,reduced());paint();if(clock.playing||clock.fleetPlaying)raf=requestAnimationFrame(tick);}
  // Paint the initial hold once so unvisited slides have a thumbnail. Inactive
  // resets still avoid repeatedly rendering the fleet or starting its clock.
  paint();
  if(kind==='evidence')void Promise.all(Object.entries(scalingMath).map(async([id,label])=>{
    const image=new Image();image.src=label.uri;await image.decode();scalingLabels[id]=image;
  })).then(()=>paint());
  return {slide,
    start(){active=true;media.reset();clock.enter(performance.now(),reduced());if(document.hidden)clock.pause(performance.now());schedule();},
    reset(){active=false;cancelAnimationFrame(raf);media.reset();const now=performance.now();clock.select(0,now);clock.pause(now);},
    hold(){active=true;const now=performance.now();clock.enter(now,reduced());clock.select(clock.stages.length-1,now);if(document.hidden)clock.pause(now);schedule();},
    forward(){const result=clock.forward(performance.now());if(reduced()&&clock.playing)clock.select(clock.stage,performance.now());schedule();return result;},
    back(){const result=clock.back(performance.now());schedule();return result;},
    pause(){active=false;clock.pause(performance.now());schedule();},
    resume(){if(document.hidden)return;active=true;clock.resume(performance.now());schedule();},
  };
}
