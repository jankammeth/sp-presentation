import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {couplingFleet,couplingAt,couplingContacts,couplingDistances,couplingSeparation,position,bezierSegments,type Vec} from './fleet-coupling-model';
import type {CouplingFrame} from './fleet-coupling-playback';
import {drawMatchingCallout} from './matching-renderer';
const C=theme.FLEET_COUPLING,F=theme.SCENE_FRAME;
function text(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,size=C.label_size,color=theme.FOREGROUND,align:CanvasTextAlign='center'){
  ctx.font=`300 ${size}px "${theme.SANS_FONT}"`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y);
}
function circle(ctx:CanvasRenderingContext2D,x:number,y:number,r:number){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);}
export function drawCouplingHeader(ctx:CanvasRenderingContext2D){
  ctx.font=`400 ${F.label_size}px "${theme.MONO_FONT}"`;ctx.fillStyle=theme.MUTED;
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.fillText('Coupled interactions',C.header[0],C.header[1]+ctx.measureText('Coupled interactions').actualBoundingBoxAscent);
}
function timeline(ctx:CanvasRenderingContext2D,time:number){
  const [left,top,w,h]=C.timeline,x=(t:number)=>left+w*t/couplingFleet.duration,y=(v:number)=>top+h*(1-v/C.distance_max);
  ctx.fillStyle=theme.PLOT.background;ctx.fillRect(left,top,w,h);
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  ctx.fillStyle=theme.SCI_CHAPTER.shared_wash;ctx.fillRect(left,y(1),w,top+h-y(1));
  ctx.beginPath();ctx.moveTo(left,y(1));ctx.lineTo(left+w,y(1));ctx.strokeStyle=C.contact_color;ctx.lineWidth=1;ctx.setLineDash(C.contact_dash);ctx.stroke();ctx.setLineDash([]);
  const current=couplingSeparation(time)/couplingFleet.separation;
  const samples=couplingDistances.filter(p=>p[0]<=time).concat([[time,current]]);
  ctx.beginPath();samples.forEach(([t,v],i)=>i?ctx.lineTo(x(t),y(v)):ctx.moveTo(x(t),y(v)));
  ctx.strokeStyle=theme.SAFE;ctx.lineWidth=C.timeline_width;ctx.stroke();
  for(const contact of couplingContacts)if(contact.time<=time+1e-9){circle(ctx,x(contact.time),y(1),C.marker_radius);ctx.fillStyle=C.contact_color;ctx.fill();}
  ctx.beginPath();ctx.moveTo(x(time),top);ctx.lineTo(x(time),top+h);ctx.strokeStyle=theme.MUTED;ctx.lineWidth=1;ctx.stroke();
  circle(ctx,x(time),y(current),C.marker_radius);ctx.fillStyle=theme.SAFE;ctx.fill();ctx.restore();
  ctx.strokeStyle=theme.PLOT.stroke;ctx.lineWidth=theme.PLOT.width;ctx.strokeRect(left,top,w,h);
  ctx.font=`400 ${F.label_size}px "${theme.MONO_FONT}"`;ctx.fillStyle=theme.MUTED;
  ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText('Minimum separation',left,top-C.timeline_label_gap);
  text(ctx,'R',left+C.timeline_reference_offset[0],y(1)+C.timeline_reference_offset[1],C.timeline_tick_size,C.contact_color,'left');
  for(const t of [0,couplingFleet.duration])text(ctx,t?'T':'0',x(t),top+h+C.timeline_tick_gap,C.timeline_tick_size,theme.MUTED);
}
export function drawCoupling(ctx:CanvasRenderingContext2D,f:CouplingFrame){
  ctx.clearRect(0,0,1600,900);ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,1600,900);
  const view=couplingAt(f.time),active=view.active?.pair??[],[left,top,w,h]=C.frame;
  const lift=(p:Vec):Vec=>[p[0],p[1],p[2]+C.lift];
  const d=new WebsiteDrawing(ctx);d.width=w;d.height=h;d.frameOffset=[left,top];
  d.center=C.center as Vec;d.azimuth=C.azimuth;d.elevation=C.elevation;d.scale=C.scale;
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  const span=C.grid_span;
  for(let a=-span;a<=span+.001;a+=C.grid_step){
    d.line([[a,-span,0],[a,span,0]],theme.GRID,C.grid_opacity,C.grid_width);
    d.line([[-span,a,0],[span,a,0]],theme.GRID,C.grid_opacity,C.grid_width);
  }
  d.line([[-span,-span,0],[span,-span,0],[span,span,0],[-span,span,0],[-span,-span,0]],theme.GRID,C.grid_opacity*2,C.grid_width);
  couplingFleet.robots.forEach((robot,i)=>{
    for(const [end,alpha] of [[couplingFleet.duration,C.ghost_opacity],[f.time,active.length&&!active.includes(i)?C.other_path_opacity:1]]){
      ctx.beginPath();bezierSegments(robot,end).forEach((piece,j)=>{
        const [a,b,c,e]=piece.map(p=>d.project(lift(p)));if(!j)ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
      });ctx.strokeStyle=theme.ROBOT_COLORS[i];ctx.globalAlpha=alpha;ctx.lineWidth=C.path_width;ctx.stroke();ctx.globalAlpha=1;
    }
    for(const end of [0,couplingFleet.duration]){
      const p=d.project(lift(position(robot,end)));circle(ctx,p.x,p.y,C.marker_radius);
      ctx.fillStyle=end?theme.BACKGROUND:theme.ROBOT_COLORS[i];ctx.fill();ctx.strokeStyle=theme.ROBOT_COLORS[i];ctx.lineWidth=1;ctx.stroke();
    }
  });
  if(view.active){
    const [i,j]=view.active.pair;
    d.line([lift(view.positions[i]),lift(view.positions[j])],C.contact_color,1,C.contact_width,C.contact_dash);
    for(const k of active){d.ring(lift(view.positions[k]),couplingFleet.separation/2,theme.ROBOT_COLORS[k],.5,'xy');d.ring(lift(view.positions[k]),couplingFleet.separation/2,theme.ROBOT_COLORS[k],.25,'xz');}
  }
  view.positions.map((p,i)=>({p:lift(p),i})).sort((a,b)=>d.project(a.p).depth-d.project(b.p).depth).forEach(({p,i})=>{
    const a=position(couplingFleet.robots[i],Math.max(0,f.time-.03)),b=position(couplingFleet.robots[i],Math.min(couplingFleet.duration,f.time+.03));
    d.drone(p,Math.atan2(b[1]-a[1],b[0]-a[0]),theme.ROBOT_COLORS[i],C.drone_size,f.time);
  });
  view.positions.forEach((p,i)=>{
    if(active.length&&!active.includes(i))return;
    const q=d.project(lift(p));ctx.save();ctx.shadowColor=theme.BACKGROUND;ctx.shadowBlur=6;
    let [dx,dy]=C.robot_label_offset;
    if(view.active){
      const other=d.project(lift(view.positions[active.find(k=>k!==i)!]));
      const length=Math.hypot(q.x-other.x,q.y-other.y)||1;
      dx=C.active_label_distance*(q.x-other.x)/length;dy=C.active_label_distance*(q.y-other.y)/length;
    }
    text(ctx,String(i+1),q.x+dx,q.y+dy,C.label_size,theme.ROBOT_COLORS[i]);ctx.restore();
  });ctx.restore();
  // Match the inward CSS border and 1.3 line-height on slides 6–7.
  ctx.save();const edge=Math.round(F.width),labelGap=F.label_inset+F.label_size*1.3/2;
  ctx.strokeStyle=F.stroke;ctx.globalAlpha=F.opacity;ctx.lineWidth=edge;
  ctx.strokeRect(left+edge/2,top+edge/2,w-edge,h-edge);ctx.globalAlpha=1;
  ctx.font=`400 ${F.label_size}px "${theme.MONO_FONT}"`;ctx.fillStyle=theme.MUTED;ctx.textBaseline='middle';
  ctx.textAlign='left';ctx.fillText('Fleet algorithm',left+F.label_inset,top+labelGap);
  ctx.fillText(`${couplingContacts.length} contacts`,left+F.label_inset,top+h-labelGap);
  ctx.textAlign='right';ctx.fillText(`t = ${f.time.toFixed(2)} s`,left+w-F.label_inset,top+labelGap);
  ctx.restore();

  // This separate diagram accumulates encounters over time. Past edges never
  // become false physical connectors between the robots' current positions.
  for(const contact of view.contacts){
    const [a,b]=contact.pair.map(i=>C.nodes[i]),current=contact===view.active;
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=current?C.contact_color:C.past_edge_color;ctx.lineWidth=current?C.active_edge_width:C.edge_width;ctx.stroke();
  }
  C.nodes.forEach(([x,y],i)=>{
    circle(ctx,x,y,C.node_radius);ctx.fillStyle=theme.BACKGROUND;ctx.fill();
    if(active.includes(i)){ctx.strokeStyle=C.contact_color;ctx.lineWidth=C.contact_width;ctx.stroke();}
    const icon=new WebsiteDrawing(ctx);icon.width=0;icon.height=0;icon.center=[0,0,0];icon.frameOffset=[x,y];icon.scale=C.node_scale;icon.azimuth=C.azimuth;icon.elevation=C.elevation;
    icon.drone([0,0,0],0,theme.ROBOT_COLORS[i],1,f.time);
    const [dx,dy]=C.node_label_offsets[i];
    text(ctx,String(i+1),x+dx,y+dy,C.label_size,theme.ROBOT_COLORS[i],dx>0?'right':'center');
  });
  drawCouplingHeader(ctx);
  timeline(ctx,f.time);
  if(f.reduction)drawMatchingCallout(ctx);
}
