import replay from '../../assets/large-fleet-replay/N100000.json';

/** Timestamp of the actual archived frame, including reverse playback and holds. */
export function largeFleetPhysicalTime(seconds:number){
  const frame=Math.floor(Math.max(0,seconds)*replay.fps+1e-6)%replay.total_frames;
  const L=replay.leg_frames,H=replay.hold_frames;
  const sample=frame<L?frame:frame<L+H?L:frame<2*L+H?2*L+H-frame:0;
  return replay.physical_duration*sample/L;
}

export function largeFleetMedia(slide:HTMLElement){
  const video=slide.querySelector<HTMLVideoElement>('.finale-large-video');
  const poster=slide.querySelector<HTMLImageElement>('.finale-large-poster');
  let entered=false,reduced=false,pending=false;
  if(video){video.muted=true;video.loop=true;video.playsInline=true;}
  return {
    sync(stage:number,running:boolean,reduce:boolean){
      if(!video)return;
      reduced=reduce;
      if(stage<7){video.pause();entered=false;return;}
      if(!entered){video.currentTime=0;entered=true;}
      if(!running||reduced||document.hidden){video.pause();return;}
      if(video.paused&&!pending){
        pending=true;
        void video.play().catch(()=>{slide.dataset.largeFleetPlayback='poster';})
          .finally(()=>{pending=false;});
      }
    },
    frame(){
      if(video&&!reduced&&video.readyState>=2)return video;
      return poster?.naturalWidth?poster:null;
    },
    get time(){return reduced||!video||video.readyState<2?replay.physical_duration:largeFleetPhysicalTime(video.currentTime);},
    get playing(){return !!video&&!video.paused;},
    diagnostics(){
      const quality=video?.getVideoPlaybackQuality?.();
      return {frames:quality?.totalVideoFrames??0,dropped:quality?.droppedVideoFrames??0};
    },
    reset(){if(video){video.pause();video.currentTime=0;}entered=false;},
  };
}

export {replay as largeFleetReplay};
