import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {corridor,boundedPosition,boundedBeziers,traceRange,type Vec} from './bounds-model';
import type {BoundsFrame} from './bounds-playback';
const B=theme.BOX_BOUNDS,F=theme.SCENE_FRAME;
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,size=B.small_size,color=theme.FOREGROUND,align:CanvasTextAlign='left',mono=false){
  ctx.font=`${mono?400:300} ${size}px "${mono?theme.MONO_FONT:theme.SANS_FONT}"`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);
}
function line(ctx:CanvasRenderingContext2D,points:number[][],color:string,width=1,dash:number[]=[]){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
function dot(ctx:CanvasRenderingContext2D,x:number,y:number,color:string,r=B.dot_radius){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function scene(ctx:CanvasRenderingContext2D,f:BoundsFrame){
  const [left,top,w,h]=B.scene_frame,d=new WebsiteDrawing(ctx);
  d.width=w;d.height=h;d.frameOffset=[left,top];d.scale=B.scene_scale;
  d.center=B.scene_center as Vec;d.azimuth=B.scene_azimuth;d.elevation=B.scene_elevation;
  const project=(p:Vec)=>{const q=d.project(p);return [q.x,q.y];};
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  for(const x of [-2,-1,0,1,2])d.line([[x,-1.8,0],[x,1.8,0]],theme.GRID,B.grid_opacity);
  for(const y of [-1,0,1])d.line([[-2.3,y,0],[2.3,y,0]],theme.GRID,B.grid_opacity);
  if(f.boundsOpacity){
    const corners=[[-2.3,-corridor.wall,0],[-2.3,corridor.wall,0],[2.3,corridor.wall,0],[2.3,-corridor.wall,0]] as Vec[];
    ctx.save();ctx.globalAlpha=f.boundsOpacity;ctx.beginPath();corners.map(project).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=B.corridor_fill;ctx.fill();
    for(const y of [-corridor.wall,corridor.wall])line(ctx,[project([-2.3,y,0]),project([2.3,y,0])],B.blue,B.bound_width,B.bound_dash);
    const label=project([-2.3,corridor.wall,0]);ctx.globalAlpha*=1-f.plotOpacity;text(ctx,'Corridor · blue robot’s center',label[0],label[1]-23,F.label_size,B.blue,'left',true);ctx.restore();
  }
  for(const i of [1,2,3,4,0]){
    const robot=corridor.robots[i],color=i===0?B.blue:B.gray;
    if(f.plotOpacity)for(const [end,alpha] of [[corridor.duration,B.ghost_opacity],[f.time,1]]){
      ctx.save();ctx.globalAlpha=f.plotOpacity*alpha;ctx.beginPath();
      boundedBeziers(robot,end).forEach((piece,j)=>{const [a,b,c,e]=piece.points.map(project);if(!j)ctx.moveTo(...a as [number,number]);ctx.bezierCurveTo(...[...b,...c,...e] as [number,number,number,number,number,number]);});
      ctx.strokeStyle=color;ctx.lineWidth=i===0?B.path_width:B.other_path_width;ctx.stroke();ctx.restore();
    }
    for(const t of [0,corridor.duration]){
      const [x,y]=project(boundedPosition(robot,t));ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fillStyle=t===0?color:theme.BACKGROUND;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.stroke();
    }
  }
  if(f.active[0]&&f.cue===1){
    const p=boundedPosition(corridor.robots[0],f.time);
    line(ctx,[project([p[0]-.3,-corridor.wall,0]),project([p[0]+.3,-corridor.wall,0])],B.active_color,4);
    dot(ctx,...project(p) as [number,number],B.active_color,5);
  }
  for(const i of [1,2,3,4,0]){
    const robot=corridor.robots[i],p=boundedPosition(robot,f.time),v=boundedPosition(robot,f.time,1),color=i===0?B.blue:B.gray;
    d.ring(p,corridor.separation/2,color,B.safety_opacity,'xy');
    d.drone(p,Math.hypot(v[0],v[1])>1e-8?Math.atan2(v[1],v[0]):i===0?0:Math.PI/2,color,B.drone_size,f.time);
  }
  ctx.restore();ctx.save();
  const edge=Math.round(F.width),labelY=top+F.label_inset+F.label_size*1.3/2;
  ctx.globalAlpha=F.opacity;ctx.strokeStyle=F.stroke;ctx.lineWidth=edge;
  ctx.strokeRect(left+edge/2,top+edge/2,w-edge,h-edge);ctx.restore();
  text(ctx,f.accepted?'✓ Bounds + separation':'5 robots',left+F.label_inset,labelY,F.label_size,f.accepted?theme.SAFE:theme.MUTED,'left',true);
  text(ctx,`t = ${f.time.toFixed(2)}`,left+w-F.label_inset,labelY,F.label_size,theme.MUTED,'right',true);
}
function plotCoordinates(index:number){
  const [left,top,w,h]=B.plot_frames[index],[min,max]=traceRange(index),pad=(max-min)*B.plot_padding;
  return {left,top,w,h,x:(t:number)=>left+w*t/corridor.duration,
    y:(v:number)=>top+h*(1-(v-min+pad)/(max-min+2*pad))};
}
function plots(ctx:CanvasRenderingContext2D,f:BoundsFrame){
  corridor.traces.forEach((trace,index)=>{
    const {left,top,w,h,x,y}=plotCoordinates(index);
    const active=f.active[index],value=boundedPosition(corridor.robots[0],f.time,trace.derivative)[trace.axis];
    ctx.fillStyle=theme.PLOT.background;ctx.fillRect(left,top,w,h);
    ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
    ctx.fillStyle=B.bound_region_fill;
    if(trace.upper!==null)ctx.fillRect(left,top,w,y(trace.upper)-top);
    if(trace.lower!==null)ctx.fillRect(left,y(trace.lower),w,top+h-y(trace.lower));
    for(const [a,b] of trace.intervals){
      ctx.save();ctx.globalAlpha*=B.active_opacity;ctx.fillStyle=B.active_color;
      ctx.fillRect(x(a),top,Math.max(0,x(Math.min(b,f.time))-x(a)),h);ctx.restore();
    }
    ctx.save();ctx.globalAlpha*=.3;line(ctx,[[left,y(0)],[left+w,y(0)]],theme.MUTED);ctx.restore();
    for(const limit of [trace.lower,trace.upper])if(limit!==null)line(ctx,[[left,y(limit)],[left+w,y(limit)]],B.active_color,B.bound_width,B.bound_dash);
    ctx.beginPath();boundedBeziers(corridor.robots[0],corridor.duration,trace.derivative).forEach((piece,i)=>{
      const h=(piece.end-piece.start)/3,p=piece.points.map((v,k)=>[x(piece.start+k*h),y(v[trace.axis])]);
      if(!i)ctx.moveTo(...p[0] as [number,number]);else ctx.lineTo(...p[0] as [number,number]);
      ctx.bezierCurveTo(...[...p[1],...p[2],...p[3]] as [number,number,number,number,number,number]);
    });ctx.strokeStyle=B.blue;ctx.lineWidth=B.trace_width;ctx.stroke();
    line(ctx,[[x(f.time),top],[x(f.time),top+h]],theme.MUTED,1.1);ctx.restore();
    ctx.strokeStyle=theme.PLOT.stroke;ctx.lineWidth=theme.PLOT.width;ctx.strokeRect(left,top,w,h);
    dot(ctx,x(f.time),y(value),B.blue);
    if(active)text(ctx,'At bound',left+w,top-B.plot_label_gap,F.label_size,B.active_color,'right',true);
  });
}
export function boundsAnnotations(f:BoundsFrame){
  const a:Record<string,{x:number;y:number;opacity:number;align:'left'|'center'|'right';color:string}>={
    problem:{x:B.problem_center[0],y:B.problem_center[1],opacity:f.problemOpacity,align:'center',color:theme.FOREGROUND},
    separation:{x:B.constraint_left,y:B.separation_y,opacity:f.problemOpacity,align:'left',color:theme.FOREGROUND},
  };
  ['position','velocity','acceleration'].forEach((key,i)=>{
    a[key]={x:B.constraint_left,y:B.bound_rows[i],opacity:f.problemOpacity*f.boundsOpacity,align:'left',color:theme.FOREGROUND};
    const {left,top,w,h,y}=plotCoordinates(i),trace=corridor.traces[i];
    a[`plot${key[0].toUpperCase()+key.slice(1)}`]={x:left,y:top-B.plot_label_gap,opacity:f.plotOpacity,align:'left',color:f.active[i]?B.active_color:theme.MUTED};
    for(const [suffix,limit] of [['Lower',trace.lower],['Upper',trace.upper]] as const){
      a[key+suffix]={x:left-B.bound_label_gap,y:limit===null?top:y(limit),opacity:limit===null?0:f.plotOpacity,align:'right',color:B.active_color};
    }
    if(i===2){
      a.timeStart={x:left,y:top+h+B.time_tick_gap,opacity:f.plotOpacity,align:'center',color:theme.MUTED};
      a.timeEnd={x:left+w,y:top+h+B.time_tick_gap,opacity:f.plotOpacity,align:'center',color:theme.MUTED};
      a.timeAxis={x:left+w/2,y:B.plot_time_y,opacity:f.plotOpacity,align:'center',color:theme.MUTED};
    }
  });
  return a;
}
export function drawBounds(ctx:CanvasRenderingContext2D,f:BoundsFrame){
  ctx.clearRect(0,0,1600,900);ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,1600,900);scene(ctx,f);
  if(f.problemOpacity){
    // Match slide 5's attached two-line heading and shared typography tokens.
    const [x,y]=B.problem_heading,S=theme.SLIDE;
    ctx.save();ctx.globalAlpha=f.problemOpacity;ctx.textAlign='left';ctx.textBaseline='top';
    ctx.fillStyle=theme.MUTED;ctx.font=`400 ${S.annotation_size}px "${theme.MONO_FONT}"`;
    ctx.fillText('Continuous-time',x,y);
    ctx.fillStyle=theme.FOREGROUND;ctx.font=`300 ${S.diagram_title_size}px "${theme.HEADER_FONT}"`;
    ctx.fillText('Optimization problem',x,y+S.annotation_size*1.35+S.problem_title_gap);
    ctx.restore();
    ctx.save();ctx.globalAlpha=f.problemOpacity*f.boundsOpacity;
    ctx.fillStyle=B.bound_callout_fill;ctx.fillRect(...B.bound_callout as [number,number,number,number]);
    ctx.font=`400 ${S.callout_label_size}px "${theme.MONO_FONT}"`;
    ctx.fillStyle=theme.CALLOUT.constraint_color;ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillText('Box constraints',B.bound_caption[0],B.bound_caption[1]);
    ctx.restore();
  }
  if(f.plotOpacity){
    ctx.save();ctx.globalAlpha=f.plotOpacity;plots(ctx,f);ctx.restore();
  }
}
