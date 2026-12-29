import theme from '../generated/theme.json';
import {cornellCorridor as clip,cornellBoundActive,corridorPlotPieces} from './cornell-corridor-model';
import {obstaclePosition} from './obstacle-model';
const C=theme.CORNELL_OBSTACLES,B=theme.BOX_BOUNDS,F=theme.SCENE_FRAME;
function text(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,size:number,color=theme.MUTED,align:CanvasTextAlign='left'){
  ctx.font=`400 ${size}px "${theme.MONO_FONT}"`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y);
}
function line(ctx:CanvasRenderingContext2D,points:number[][],color:string,width=1,dash:number[]=[]){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
function plotCoordinates(index:number){
  const trace=clip.traces[index],[left,top,w,h]=C.plot_frames[index];
  const lo=Math.min(trace.lower,...trace.range),hi=Math.max(trace.upper,...trace.range),pad=(hi-lo)*B.plot_padding;
  return {left,top,w,h,x:(t:number)=>left+w*t/clip.duration,y:(v:number)=>top+h*(hi+pad-v)/(hi-lo+2*pad)};
}
export function drawCorridorPlots(ctx:CanvasRenderingContext2D,time:number){
  const active=cornellBoundActive(time);
  clip.traces.forEach((trace,i)=>{
    const {left,top,w,h,x,y}=plotCoordinates(i);
    ctx.fillStyle=theme.PLOT.background;ctx.fillRect(left,top,w,h);
    ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
    ctx.fillStyle=B.bound_region_fill;ctx.fillRect(left,top,w,y(trace.upper)-top);ctx.fillRect(left,y(trace.lower),w,top+h-y(trace.lower));
    ctx.save();ctx.globalAlpha=B.active_opacity;ctx.fillStyle=B.active_color;
    for(const [a,b] of trace.intervals)if(time>a)ctx.fillRect(x(a),top,x(Math.min(b,time))-x(a),h);
    ctx.restore();
    ctx.save();ctx.globalAlpha*=.3;line(ctx,[[left,y(0)],[left+w,y(0)]],theme.MUTED);ctx.restore();
    for(const limit of [trace.lower,trace.upper])line(ctx,[[left,y(limit)],[left+w,y(limit)]],B.active_color,B.bound_width,B.bound_dash);
    ctx.beginPath();
    corridorPlotPieces(clip.robots[trace.robot],trace.derivative,trace.axis,trace.origin).forEach((piece,k)=>{
      const points=piece.map(([t,v])=>[x(t),y(v)]);
      if(!k)ctx.moveTo(...points[0] as [number,number]);else ctx.lineTo(...points[0] as [number,number]);
      ctx.bezierCurveTo(...points.slice(1).flat() as [number,number,number,number,number,number]);
    });ctx.strokeStyle=C.green;ctx.lineWidth=B.trace_width;ctx.stroke();
    line(ctx,[[x(time),top],[x(time),top+h]],theme.MUTED,1.1);ctx.restore();
    ctx.strokeStyle=theme.PLOT.stroke;ctx.lineWidth=theme.PLOT.width;ctx.strokeRect(left,top,w,h);
    const value=obstaclePosition(clip.robots[trace.robot],time,trace.derivative)[trace.axis]-trace.origin;
    ctx.beginPath();ctx.arc(x(time),y(value),B.dot_radius,0,2*Math.PI);ctx.fillStyle=C.green;ctx.fill();
    if(active[i])text(ctx,'At bound',left+w,top-B.plot_label_gap,F.label_size,B.active_color,'right');
  });
}
/** Same typeset annotations and bound notation as the semester slide. */
export function cornellObstacleAnnotations(time:number,revealed=true){
  const active=cornellBoundActive(time),opacity=revealed?1:0;
  const labels:Record<string,{x:number;y:number;opacity:number;align:'left'|'center'|'right';color:string}>={};
  ['velocity','acceleration'].forEach((key,i)=>{
    const {left,top,w,h,y}=plotCoordinates(i),trace=clip.traces[i];
    labels[`plot${key[0].toUpperCase()+key.slice(1)}`]={x:left,y:top-B.plot_label_gap,opacity,align:'left',color:active[i]?B.active_color:theme.MUTED};
    for(const [suffix,bound] of [['Lower',trace.lower],['Upper',trace.upper]] as const){
      labels[key+suffix]={x:left-B.bound_label_gap,y:y(bound),opacity,align:'right',color:B.active_color};
    }
    if(i===1){
      labels.timeStart={x:left,y:top+h+B.time_tick_gap,opacity,align:'center',color:theme.MUTED};
      labels.timeEnd={x:left+w,y:top+h+B.time_tick_gap,opacity,align:'center',color:theme.MUTED};
      labels.timeAxis={x:left+w/2,y:B.plot_time_y,opacity,align:'center',color:theme.MUTED};
    }
  });
  return labels;
}
