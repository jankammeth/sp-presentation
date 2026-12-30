import clip from '../../assets/campus-replay/flight.json';
import theme from '../generated/theme.json';
import {drawCorridorPlots} from './cornell-corridor-renderer';

export function campusProgress(mediaTime:number,totalFrames=0){
  const timed=Math.floor(mediaTime*clip.fps+1e-6);
  // Gecko updates currentTime in 40 ms steps. Its presented + dropped frame
  // count advances for every frame. Ignore unavailable or buffered counts.
  const presented=totalFrames-1;
  const frame=presented>=0&&Math.abs(presented-timed)<=Math.ceil(.04*clip.fps)?presented:timed;
  return Math.max(0,Math.min(clip.frames-1,frame))/clip.frames;
}

export function drawCampusFrame(ctx:CanvasRenderingContext2D,video:HTMLVideoElement,time:number){
  const [x,y,w,h]=clip.rect;
  if(!video.isConnected){
    // Keep decoded frames on the compositor. Reading them back through
    // drawImage stalls Gecko even at a one-to-one pixel ratio.
    video.className='campus-flight';
    video.style.cssText=`position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;margin:0;max-width:none;max-height:none;pointer-events:none`;
    video.setAttribute('aria-hidden','true');
    ctx.canvas.after(video);
  }
  ctx.fillStyle=theme.BACKGROUND;
  ctx.fillRect(x+w,0,theme.SLIDE.width-x-w,theme.SLIDE.height);
  drawCorridorPlots(ctx,time);
}

/** Decode only after a slow reveal. Stop all pending callbacks on navigation. */
export function campusMedia(slide:HTMLElement,onFrame:(progress:number,video:HTMLVideoElement)=>void,
  onFinish:()=>void,onFailure:()=>void){
  const template=slide.querySelector<HTMLTemplateElement>('template.campus-media');
  let video:HTMLVideoElement|undefined,failed=false,active=false,callback=0,timeout=0,generation=0;
  function stop(rewind=false){
    active=false;generation++;clearTimeout(timeout);
    if(!video)return;
    cancelAnimationFrame(callback);
    video.pause();video.remove();
    // Starting a new media load resets the frame count for the next flight.
    if(rewind&&video.currentTime)video.load();
  }
  function fail(){
    if(!active)return;
    failed=true;stop();onFailure();
  }
  function watch(element:HTMLVideoElement){
    // Gecko can deliver just 25 video callbacks/s while presenting all 60
    // frames. Sample the media clock at display refresh, never a second timer.
    let last=-1;
    timeout=window.setTimeout(fail,1000);
    function tick(){
      if(!active)return;
      const progress=campusProgress(element.currentTime,element.getVideoPlaybackQuality?.().totalVideoFrames);
      if(element.readyState>=2&&!element.seeking&&progress!==last){
        clearTimeout(timeout);
        timeout=window.setTimeout(fail,1000);
        last=progress;
        onFrame(progress,element);
      }
      callback=requestAnimationFrame(tick);
    }
    callback=requestAnimationFrame(tick);
  }
  return {
    get active(){return active;},
    prepare(renderMs:number){
      if(!template||video||failed||renderMs<1000/30)return;
      const element=document.importNode(template.content,true).querySelector('video');
      if(!element?.canPlayType('video/mp4'))return;
      video=element;video.muted=true;
      video.addEventListener('error',fail);
      video.addEventListener('ended',()=>{if(active&&video?.ended){stop();onFinish();}});
      video.load();
    },
    play(){
      if(!video||failed||video.error)return false;
      if(active)return true;
      active=true;
      const id=++generation;
      watch(video);
      void video.play().catch(()=>{if(id===generation)fail();});
      return true;
    },
    stop,
  };
}
