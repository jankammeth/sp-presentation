import data from '../../assets/rss-tracking/animation.json';
import theme from '../generated/theme.json';

export const trackingData=data;
export const trackingWindow=data.window_s;
export const trackingDuration=theme.TRACKING.duration_seconds;
export const trackingSpeed=(trackingWindow[1]-trackingWindow[0])/trackingDuration;
/** Display elapsed time while preserving original recording timestamps internally. */
export const trackingElapsed=(time:number)=>time-trackingWindow[0];
/** Reflected presentation coordinate; never mutate the archived positions. */
export const trackingDisplayX=(x:number)=>theme.TRACKING.spatial_x_reflection-x;

/** A recorded-time prefix, including a linearly interpolated current sample. */
export function timedPrefix(series:number[][],time:number):number[][] {
  let low=0,high=series.length;
  while(low<high){const mid=(low+high)>>>1;if(series[mid][0]<=time)low=mid+1;else high=mid;}
  if(low===0)return [];
  const prefix=series.slice(0,low);
  if(low<series.length&&series[low-1][0]<time){
    const a=series[low-1],b=series[low],u=(time-a[0])/(b[0]-a[0]);
    prefix.push(a.map((value,k)=>k===0?time:value+u*(b[k]-value)));
  }
  return prefix;
}

export function trackingFrame(time:number){
  time=Math.min(trackingWindow[1],Math.max(trackingWindow[0],time));
  return {time,complete:time>=trackingWindow[1],robots:data.robots.map(robot=>({
    positions:timedPrefix(robot.positions,time),errors:timedPrefix(robot.errors,time),
    rmse:robot.rmse_m,
  }))};
}

/** Shared physical clock for the executed paths and both error traces. */
export class TrackingPlayback {
  time=trackingWindow[0];
  playing=false;
  private last=0;
  private elapsed=0;
  get complete(){return this.time>=trackingWindow[1];}
  update(now:number){
    if(this.playing){
      this.elapsed=Math.min(trackingDuration*1000,this.elapsed+Math.max(0,now-this.last));
      this.time=trackingWindow[0]+this.elapsed/(trackingDuration*1000)*(trackingWindow[1]-trackingWindow[0]);
      this.last=now;
      if(this.complete)this.playing=false;
    }
  }
  reset(){this.elapsed=0;this.time=trackingWindow[0];this.playing=false;}
  hold(){this.elapsed=trackingDuration*1000;this.time=trackingWindow[1];this.playing=false;}
  resume(now:number){if(!this.complete){this.last=now;this.playing=true;}}
  pause(now:number){this.update(now);this.playing=false;}
  forward(){
    this.hold();return 'advance' as const;
  }
}
