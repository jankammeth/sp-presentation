import layout from '../../assets/rss-tracking/figures/layout.json';
import theme from '../generated/theme.json';
import {trackingElapsed,trackingFrame,trackingDisplayX} from './tracking-playback';

type Plot=typeof layout.spatial;
function map(plot:Plot,x:number,y:number):[number,number]{
  const box=plot.plot;
  return [box.x+(x-plot.xlim[0])/(plot.xlim[1]-plot.xlim[0])*box.width,
    box.y+box.height-(y-plot.ylim[0])/(plot.ylim[1]-plot.ylim[0])*box.height];
}
function clip(ctx:CanvasRenderingContext2D,plot:Plot){
  const box=plot.plot;ctx.beginPath();ctx.rect(box.x,box.y,box.width,box.height);ctx.clip();
}
function line(ctx:CanvasRenderingContext2D,points:[number,number][]){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
}

/** Transparent overlays over Matplotlib axes; all traces use one recorded time. */
export function drawTracking(spatial:CanvasRenderingContext2D,error:CanvasRenderingContext2D,time:number){
  const frame=trackingFrame(time),style=theme.TRACKING;
  for(const [ctx,plot] of [[spatial,layout.spatial],[error,layout.error]] as const){
    ctx.clearRect(0,0,plot.width,plot.height);ctx.save();clip(ctx,plot);
    ctx.strokeStyle=style.execution_color;ctx.fillStyle=style.execution_color;
    ctx.lineCap='round';ctx.lineJoin='round';
  }
  frame.robots.forEach((robot,i)=>{
    spatial.setLineDash([]);
    spatial.globalAlpha=style.execution_opacity;spatial.lineWidth=style.execution_width;
    const points=robot.positions.map(row=>map(layout.spatial,trackingDisplayX(row[1]),row[2]));
    line(spatial,points);
    error.strokeStyle=style.error_colors[i];
    error.setLineDash(style.series_dashes[i]??[]);error.lineWidth=style.error_width;
    line(error,robot.errors.map(row=>map(layout.error,trackingElapsed(row[0]),row[1])));
  });
  if(frame.complete){
    error.strokeStyle=style.rmse_color;error.lineWidth=style.rmse_width;
    frame.robots.forEach((robot,i)=>{
      error.setLineDash(style.series_dashes[i]??[]);
      line(error,[map(layout.error,layout.error.xlim[0],robot.rmse),
        map(layout.error,layout.error.xlim[1],robot.rmse)]);
    });
  }
  if(!frame.complete){
    error.strokeStyle=style.execution_color;
    error.setLineDash([]);error.lineWidth=1;error.globalAlpha=.3;
    line(error,[map(layout.error,trackingElapsed(time),layout.error.ylim[0]),
      map(layout.error,trackingElapsed(time),layout.error.ylim[1])]);
  }
  spatial.restore();error.restore();
  return frame;
}

export {layout as trackingLayout};
