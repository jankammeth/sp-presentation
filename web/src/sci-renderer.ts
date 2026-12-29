import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {arc,arcCurves,clearance,insertion,couplingState,insertionPairs,contactKey,position,bezierSegments,separation,distanceTimes,type Vec,type InsertionState,type Contact,type Robot} from './sci-model';
import {insertionView,type SciFrame} from './sci-playback';
import {mix} from './model';
import type {InsertionTransition} from './insertion-transition';
const S=theme.SCI_CHAPTER,C=theme.ROBOT_COLORS;
type Point={x:number;y:number};
export type Annotation={x:number;y:number;opacity:number;align?:'left'|'center'|'right'};
const line=(c:CanvasRenderingContext2D,a:Point,b:Point,color=theme.MUTED,width=1,alpha=1,dash:number[]=[])=>{
  c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.restore();
};
function dot(c:CanvasRenderingContext2D,p:Point,color:string,r=S.contact_radius,open=false,alpha=1){
  c.save();c.globalAlpha=alpha;c.beginPath();c.arc(p.x,p.y,r,0,2*Math.PI);c.fillStyle=open?theme.BACKGROUND:color;c.strokeStyle=color;c.lineWidth=1.5;c.fill();if(open)c.stroke();c.restore();
}
function text(c:CanvasRenderingContext2D,value:string,x:number,y:number,color=theme.FOREGROUND,size=S.small_size,align:CanvasTextAlign='left'){
  c.font=`300 ${size}px "${theme.SANS_FONT}"`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(value,x,y);
}
function mono(c:CanvasRenderingContext2D,value:string,x:number,y:number,color=theme.FOREGROUND,size=S.small_size,align:CanvasTextAlign='left'){
  c.font=`400 ${size}px "${theme.MONO_FONT}"`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(value,x,y);
}
function frame(c:CanvasRenderingContext2D,box:number[],cssBorder=false){
  c.save();c.strokeStyle=theme.SCENE_FRAME.stroke;c.globalAlpha=theme.SCENE_FRAME.opacity;
  // CSS floors fractional border widths and draws inside the scene box (slides 6–7).
  c.lineWidth=cssBorder?Math.floor(theme.SCENE_FRAME.width):theme.SCENE_FRAME.width;
  const inset=cssBorder?c.lineWidth/2:0;
  c.strokeRect(box[0]+inset,box[1]+inset,box[2]-2*inset,box[3]-2*inset);c.restore();
}
function clip(c:CanvasRenderingContext2D,box:number[]){c.beginPath();c.rect(...box as [number,number,number,number]);c.clip();}
function polyline(c:CanvasRenderingContext2D,points:Point[],color:string,width:number,opacity=1,dash:number[]=[]){
  if(!points.length)return;c.save();c.globalAlpha=opacity;c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();c.restore();
}
function path(c:CanvasRenderingContext2D,robot:Robot,project:(p:Vec)=>Point,color:string,opacity=1,endTime=10,width=S.path_width){
  c.save();c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=opacity;c.beginPath();
  bezierSegments(robot,endTime).forEach((part,i)=>{const [a,b,d,e]=part.map(project);if(!i)c.moveTo(a.x,a.y);c.bezierCurveTo(b.x,b.y,d.x,d.y,e.x,e.y);});c.stroke();c.restore();
}
function arrow(c:CanvasRenderingContext2D,a:Point,b:Point,color=theme.MUTED,alpha=1){
  line(c,a,b,color,1.5,alpha);const v=Math.atan2(b.y-a.y,b.x-a.x),r=7;
  for(const s of [-1,1])line(c,b,{x:b.x-r*Math.cos(v+s*.45),y:b.y-r*Math.sin(v+s*.45)},color,1.5,alpha);
}
function diamond(c:CanvasRenderingContext2D,p:Point,color=theme.DANGER){
  c.save();c.beginPath();c.moveTo(p.x,p.y-7);c.lineTo(p.x+7,p.y);c.lineTo(p.x,p.y+7);c.lineTo(p.x-7,p.y);c.closePath();c.fillStyle=theme.BACKGROUND;c.strokeStyle=color;c.lineWidth=2;c.fill();c.stroke();c.restore();
}

/** Linear physical-error axis: zero and minus tolerance keep fixed pixel heights. */
export function arcErrorPlot(f:SciFrame){
  const [x,y,w,h]=S.arc_plot,xr=S.arc_time_window,tolerance=arc.settings[f.setting].tolerance;
  const yr=S.arc_error_limits.map(v=>v*tolerance);
  const project=(t:number,v:number)=>({x:x+(t-xr[0])/(xr[1]-xr[0])*w,y:y+h-(v-yr[0])/(yr[1]-yr[0])*h});
  const tickIndex=S.arc_error_ticks.findIndex(v=>v<=-yr[0]*(1+1e-12));
  return {xr,yr,tolerance,project,tickIndex,toleranceVisible:-tolerance>=yr[0]};
}
function arcZoom(c:CanvasRenderingContext2D,opacity:number){
  // Display-only callout adapted from tex/figures/opener_radius.tex. The curved
  // bracket encloses the archived sustained-contact interval, without changing
  // the spatial scale or the saved trajectory. Its leader opens into the error view.
  const [cx,cy]=S.arc_center,radius=arc.radius*S.arc_scale;
  const angles=arc.reference.atoms.map(([,x,y])=>Math.atan2(y,-x));
  const a=Math.min(...angles)-S.arc_zoom_angle_pad,b=Math.max(...angles)+S.arc_zoom_angle_pad;
  const point=(angle:number,r:number)=>({x:cx+r*Math.cos(angle),y:cy+r*Math.sin(angle)});
  const outer=radius+S.arc_zoom_radius_gap,inner=radius+S.arc_zoom_cap_gap;
  const start=point((a+b)/2,outer),[x,y,,h]=S.arc_plot;
  const target={x,y:y+h*S.arc_zoom_target_fraction};
  c.save();c.strokeStyle=theme.MUTED;c.lineWidth=S.arc_zoom_width;c.globalAlpha=opacity*S.arc_zoom_opacity;
  c.beginPath();c.arc(cx,cy,outer,a,b);c.stroke();
  for(const angle of [a,b]){const p=point(angle,inner),q=point(angle,outer);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();}
  c.beginPath();c.moveTo(start.x,start.y);
  c.bezierCurveTo(start.x+S.arc_zoom_bend,start.y+S.arc_zoom_bend*.25,target.x-S.arc_zoom_bend,target.y,target.x,target.y);c.stroke();
  c.restore();
}
function drawArc(c:CanvasRenderingContext2D,f:SciFrame){
  const setting=arc.settings[f.setting],scale=S.arc_scale;
  const project=(p:Vec)=>({x:S.arc_center[0]-p[0]*scale,y:S.arc_center[1]+p[1]*scale});
  const [fx,fy,fw,fh]=S.arc_frame,inset=S.arc_inset;
  c.fillStyle=theme.BACKGROUND;c.fillRect(fx,fy,fw,fh);
  c.save();clip(c,[fx+inset,fy+inset,fw-2*inset,fh-2*inset]);const o=project([0,0,0]);
  c.beginPath();c.arc(o.x,o.y,arc.radius*scale,0,2*Math.PI);c.fillStyle=S.disc_fill;c.fill();c.strokeStyle=theme.GRID;c.lineWidth=.8;c.stroke();
  polyline(c,arc.reference.trajectory.map(p=>project([p[1],p[2],0])),S.reference_color,S.reference_width,.6);
  path(c,arcCurves[f.setting],project,S.arc_curve_color,1,arc.duration,S.arc_curve_width);
  for(const contact of setting.contacts)dot(c,project(position(arcCurves[f.setting],contact.time)),S.reaction_color,S.contact_radius);
  for(const t of [0,arc.duration])dot(c,project(position(arcCurves[2],t)),C[0],5,t===arc.duration);
  const edge=project([arc.radius,0,0]);line(c,o,edge,theme.MUTED,1,.45,S.dash);text(c,'R',(o.x+edge.x)/2,o.y-18,theme.MUTED);
  dot(c,o,theme.MUTED,S.arc_center_radius);
  c.restore();frame(c,S.arc_frame,true);
  const F=theme.SCENE_FRAME;
  mono(c,'Boundary arc approximation',fx+F.label_inset,fy+F.label_inset+F.label_size*.65,theme.MUTED,F.label_size);
  mono(c,`${setting.contacts.length} contacts`,fx+F.label_inset,fy+fh-F.label_inset-F.label_size*.65,theme.MUTED,F.label_size);
  arcZoom(c,1);

  const [x,y,w,h]=S.arc_plot,{xr,yr,tolerance,project:projectPlot,tickIndex,toleranceVisible}=arcErrorPlot(f);
  const ts=[...Array.from({length:500},(_,i)=>xr[0]+(xr[1]-xr[0])*i/499),setting.checks.minimum.time,...setting.contacts.map(v=>v.time)].sort((a,b)=>a-b);
  c.save();c.fillStyle=theme.PLOT.background;c.fillRect(x,y,w,h);clip(c,S.arc_plot);
  const toleranceY=projectPlot(xr[0],-tolerance).y;
  c.fillStyle=S.shared_wash;c.fillRect(x,toleranceY,w,y+h-toleranceY);
  line(c,projectPlot(xr[0],0),projectPlot(xr[1],0),S.reference_color,1,.5);
  line(c,projectPlot(xr[0],-tolerance),projectPlot(xr[1],-tolerance),S.reaction_color,S.arc_tolerance_width,1,S.dash);
  polyline(c,ts.map(t=>projectPlot(t,clearance(f.setting,t))),S.arc_curve_color,S.arc_curve_width);
  for(const a of setting.contacts)dot(c,projectPlot(a.time,0),S.reaction_color,4);
  c.restore();c.strokeStyle=theme.PLOT.stroke;c.lineWidth=theme.PLOT.width;c.strokeRect(x,y,w,h);
  for(const v of [-S.arc_error_ticks[tickIndex],0]){const p=projectPlot(xr[0],v);line(c,{x:p.x-theme.PLOT.tick_length,y:p.y},p);}
  text(c,'0',x-S.arc_tick_gap,projectPlot(xr[0],0).y,theme.MUTED,S.tick_size,'right');
  const toleranceLabelY=projectPlot(xr[0],-tolerance).y+S.arc_tolerance_label_inset[1];
  if(toleranceVisible&&toleranceLabelY<y+h-S.small_size/2)text(c,'Tolerance',x+w-S.arc_tolerance_label_inset[0],toleranceLabelY,S.reaction_color,S.small_size,'right');
  for(const t of S.arc_time_ticks){const p=projectPlot(t,yr[0]);line(c,p,{x:p.x,y:p.y+theme.PLOT.tick_length});text(c,t.toFixed(1),p.x,y+h+S.arc_time_tick_offset,theme.MUTED,S.tick_size,'center');}
  text(c,'Time (s)',x+w/2,y+h+S.arc_time_label_offset,theme.MUTED,S.small_size,'center');
}

/** Orthographic overhead camera from the website replay, using the original drone mesh. */
export function flightCamera(c:CanvasRenderingContext2D,box:number[]){
  const d=new WebsiteDrawing(c);d.width=box[2];d.height=box[3];d.frameOffset=[box[0],box[1]-box[3]*.03];
  d.azimuth=S.flight_azimuth;d.elevation=S.flight_elevation;d.scale=S.flight_scale;d.center=S.flight_center as Vec;d.lift=0;return d;
}
function contacts(c:CanvasRenderingContext2D,state:InsertionState,d:WebsiteDrawing,opacity=1,color=S.reaction_color){
  for(const contact of state.contacts){
    const points=contact.pair.map(i=>d.project(position(state.robots[i],contact.time)));
    line(c,points[0],points[1],color,2,opacity);
    points.forEach(p=>dot(c,p,color,4,false,opacity));
  }
}
function fleet(c:CanvasRenderingContext2D,state:InsertionState,box:number[],opacity=1,endTime=10){
  const d=flightCamera(c,box);state.robots.forEach((robot,i)=>{
    path(c,robot,p=>d.project(p),C[i],opacity*S.path_opacity,endTime);
    for(const t of [0,10])dot(c,d.project(position(robot,t)),C[i],4,t===10,opacity);
  });return d;
}
function drones(c:CanvasRenderingContext2D,state:InsertionState,time:number,d:WebsiteDrawing){
  const ps=state.robots.map(r=>position(r,time));
  for(let i=0;i<ps.length;i++){
    d.ring(ps[i],insertion.separation/2,C[i],.35);
    for(let j=0;j<i;j++)if(Math.hypot(...ps[i].map((v,k)=>v-ps[j][k]))<insertion.separation)d.collisionOverlap([ps[i],ps[j]],insertion.separation/2,1);
  }
  ps.forEach((p,i)=>d.drone(p,0,C[i],S.flight_drone_size,time));
}
function timelineDrone(c:CanvasRenderingContext2D,x:number,y:number,color:string){
  const d=new WebsiteDrawing(c);d.width=0;d.height=0;d.frameOffset=[x,y];d.center=[0,0,0];d.azimuth=0;d.elevation=S.flight_elevation;d.scale=S.timeline_drone_size;d.drone([0,0,0],0,color,1,0);
}
export function timelineLayout(f:SciFrame){
  const u=f.stage===7?f.eased:0;const values=S.timeline.map((v,i)=>mix(v,S.timeline_end[i],u));
  return {left:values[0],top:values[1],width:values[2],gap:values[3],x:(t:number)=>values[0]+t/10*values[2]};
}
function drawCoupling(c:CanvasRenderingContext2D,f:SciFrame){
  const stage=f.stage,L=timelineLayout(f),n=stage<4?2:3,cs=couplingState.contacts.slice(0,stage<4?1:2);
  const row=(i:number)=>L.top+i*L.gap;
  if(stage===5||stage===6){c.fillStyle=S.shared_wash;c.fillRect(L.left-15,row(1)-28,L.width+30,56);}
  for(let i=0;i<n;i++){
    line(c,{x:L.left,y:row(i)},{x:L.left+L.width,y:row(i)},C[i],stage>=1?2.4:1.6,.7);
    timelineDrone(c,L.left-52,row(i),C[i]);text(c,String(i+1),L.left-82,row(i),C[i],S.label_size,'center');
    dot(c,{x:L.left,y:row(i)},C[i],4);dot(c,{x:L.left+L.width,y:row(i)},C[i],4,true);
  }
  if(stage===1){
    const at=L.x(cs[0].time);
    for(const i of [0,1]){line(c,{x:L.left,y:row(i)},{x:mix(L.left,at,f.eased),y:row(i)},C[i],5);line(c,{x:at,y:row(i)},{x:mix(at,L.left+L.width,f.eased),y:row(i)},C[i],5);}
  }
  if(stage===5){const a=L.x(cs[0].time),b=L.x(cs[1].time);line(c,{x:a,y:row(1)},{x:mix(a,b,f.eased),y:row(1)},C[1],6);}
  for(const contact of cs){
    const x=L.x(contact.time),[i,j]=contact.pair;
    line(c,{x,y:row(i)},{x,y:row(j)},S.reaction_color,S.timeline_contact_width);
    for(const r of [i,j])dot(c,{x,y:row(r)},S.reaction_color,6);
    text(c,`${i+1}–${j+1}`,x+16,(row(i)+row(j))/2,S.reaction_color,S.small_size);
  }
  const bottom=row(n-1)+50;
  text(c,'0',L.left,bottom,theme.MUTED,S.small_size,'center');text(c,'T',L.left+L.width,bottom,theme.MUTED,S.small_size,'center');
  text(c,'Time',L.left+L.width/2,bottom,theme.MUTED,S.small_size,'center');
  if(stage>=3&&stage<6){
    for(let i=0;i<cs.length;i++){
      const y=S.block_top+i*(S.block_height+S.block_gap);
      c.fillStyle=S.wash;c.fillRect(S.block_left,y,S.block_width,S.block_height);
      text(c,`Contact ${cs[i].pair.map(v=>v+1).join('–')}`,S.block_left+22,y+27,S.reaction_color,S.small_size);
    }
    if(stage===5){
      const x=S.block_left+S.block_width+17,a=S.block_top+S.block_height/2,b=a+S.block_height+S.block_gap;
      line(c,{x,y:a},{x,y:b},C[1],2);line(c,{x:x-17,y:a},{x,y:a},C[1],2);line(c,{x:x-17,y:b},{x,y:b},C[1],2);
    }
  }
  if(stage>=6){c.fillStyle=S.wash;c.fillRect(S.block_left,S.block_top,S.block_width,270);}
  if(stage===7){
    c.save();clip(c,S.reconstruction_frame);const d=fleet(c,couplingState,S.reconstruction_frame,f.eased,10*f.eased);
    if(f.progress===1)contacts(c,couplingState,d);c.restore();frame(c,S.reconstruction_frame);
  }
}

export type InsertionSceneOptions={reactionColor?:string;traceColor?:string;spatialContacts?:Contact[];plotContacts?:Contact[];sceneFrame?:number[]};
function distancePlot(c:CanvasRenderingContext2D,f:SciFrame,v=insertionView(f),violation=[2,3,5,6,8,9].includes(f.stage),checkedThrough?:number,transition?:InsertionTransition,options:InsertionSceneOptions={}){
  const reaction=options.reactionColor??S.reaction_color;
  const [x,y,w,h]=S.plot;
  const project=(t:number,r:number)=>({x:x+t/insertion.duration*w,y:y+h-r/S.distance_max*h});
  c.fillStyle=theme.PLOT.background;c.fillRect(x,y,w,h);
  c.save();clip(c,S.plot);c.fillStyle=S.shared_wash;c.fillRect(x,project(0,1).y,w,h/S.distance_max);
  const draw=(state:InsertionState,opacity:number,color:string)=>polyline(c,distanceTimes(state,S.plot_samples).map(t=>project(t,separation(state,t).distance)),color,2.4,opacity);
  if(transition)polyline(c,transition.plot.map(p=>project(p.time,p.distance)),options.traceColor??theme.FOREGROUND,2.4);
  else{
    if(v.previous)draw(v.previous,(1-v.reveal)*.6,theme.MUTED);
    draw(v.state,v.reveal,options.traceColor??(v.checked?theme.SAFE:theme.FOREGROUND));
  }
  if(checkedThrough!==undefined){
    const times=distanceTimes(v.state,S.plot_samples).filter(t=>t<checkedThrough);times.push(checkedThrough);
    polyline(c,times.map(t=>project(t,separation(v.state,t).distance)),theme.SAFE,2.4);
  }
  line(c,project(0,1),project(10,1),reaction,1.2,.65,S.dash);
  if(transition){
    for(const contact of transition.contacts){
      const distance=Math.hypot(...contact.points[0].map((v,k)=>v-contact.points[1][k]));
      const p=project(contact.time,distance);
      if(contact.added&&transition.amount<1)diamond(c,p,reaction);else dot(c,p,reaction,4);
    }
  }else for(const contact of options.plotContacts??v.state.contacts)dot(c,project(contact.time,separation(v.state,contact.time).distance),reaction,4,false,v.reveal);
  if(v.matching&&v.previous&&f.progress>0){
    for(const previous of v.previous.contacts){
      const next=(transition?.contacts??v.state.contacts).find(a=>contactKey(a)===contactKey(previous))!;
      const a=project(previous.time,1),b=project(next.time,1);
      dot(c,a,theme.MUTED,5,true,.6);if(Math.abs(a.x-b.x)>5)arrow(c,{x:a.x,y:a.y-15},{x:b.x,y:b.y-15},reaction,f.eased);
    }
  }
  if(v.time!==null){
    const p=project(v.time,separation(v.state,v.time).distance);
    line(c,{x:p.x,y},{x:p.x,y:y+h},theme.MUTED,1,.6,S.dash);
    if(violation)diamond(c,p);else dot(c,p,options.traceColor??(v.checked?theme.SAFE:theme.FOREGROUND),5);
  }
  c.restore();c.strokeStyle=theme.PLOT.stroke;c.lineWidth=theme.PLOT.width;c.strokeRect(x,y,w,h);
  mono(c,'R',x+S.plot_reference_offset[0],project(0,1).y+S.plot_reference_offset[1],reaction,S.tick_size);
  for(const t of [0,insertion.duration])mono(c,t?'T':'0',project(t,0).x,y+h+S.plot_tick_gap,theme.MUTED,S.tick_size,'center');
  c.font=`400 ${theme.SCENE_FRAME.label_size}px "${theme.MONO_FONT}"`;c.fillStyle=theme.MUTED;
  c.textAlign='left';c.textBaseline='middle';c.fillText('Minimum separation',x,y-S.plot_label_gap);
}
/** Shared archived motion/plot, separated from slide-specific algorithm narration. */
export function drawInsertionScene(c:CanvasRenderingContext2D,f:SciFrame,v=insertionView(f),violation=[2,3,5,6,8,9].includes(f.stage),checkedThrough?:number,transition?:InsertionTransition,options:InsertionSceneOptions={}){
  const reaction=options.reactionColor??S.reaction_color;
  // The visible frame may grow without shifting the original camera projection.
  const box=S.flight_frame,sceneFrame=options.sceneFrame??box;
  c.save();clip(c,sceneFrame);
  let d:WebsiteDrawing;
  if(transition){
    d=flightCamera(c,box);
    transition.curves.forEach((parts,i)=>{
      c.save();c.strokeStyle=C[i];c.lineWidth=S.path_width;c.globalAlpha=S.path_opacity;c.beginPath();
      parts.forEach((part,j)=>{const [a,b,q,e]=part.points.map(p=>d.project(p));if(!j)c.moveTo(a.x,a.y);c.bezierCurveTo(b.x,b.y,q.x,q.y,e.x,e.y);});
      c.stroke();c.restore();
      for(const t of [0,insertion.duration])dot(c,d.project(transition.at(i,t)),C[i],4,t===insertion.duration);
    });
    for(const contact of transition.contacts){
      const points=contact.points.map(p=>d.project(p)),pending=contact.added&&transition.amount<1;
      line(c,points[0],points[1],reaction,2,1,pending?S.dash:[]);
      for(const p of points)if(pending)diamond(c,p,reaction);else dot(c,p,reaction,4);
    }
  }else{
    if(v.previous){const old=fleet(c,v.previous,box,(1-v.reveal)*.65);contacts(c,v.previous,old,(1-v.reveal)*.55,reaction);}
    d=fleet(c,v.state,box,v.reveal);contacts(c,{...v.state,contacts:options.spatialContacts??v.state.contacts},d,v.reveal,reaction);
  }
  if(v.time!==null)drones(c,v.state,v.time,d);
  if(violation){
    const event=v.state.minimum,ps=event.pair.map(i=>d.project(position(v.state.robots[i],event.time)));
    line(c,ps[0],ps[1],theme.DANGER,2,1,S.dash);ps.forEach(p=>diamond(c,p));
    const midpoint={x:(ps[0].x+ps[1].x)/2,y:(ps[0].y+ps[1].y)/2};
    mono(c,`Pair ${event.pair.map(i=>i+1).join('–')}`,midpoint.x+28,midpoint.y-30,theme.DANGER,theme.SCENE_FRAME.label_size);
  }
  c.restore();frame(c,sceneFrame,true);distancePlot(c,f,v,violation,checkedThrough,transition,options);
}
function drawInsertion(c:CanvasRenderingContext2D,f:SciFrame){
  const v=insertionView(f),s=f.stage;
  drawInsertionScene(c,f,v);
  const number=v.state.contacts.length+(v.pending?1:0);
  if(number){
    text(c,`${number} contact${number===1?'':'s'}`,S.system_left,S.system_top-42,theme.MUTED,S.small_size);
    insertionPairs.slice(0,number).forEach((pair,i)=>{
      const contact=v.state.contacts.find(a=>contactKey(a)===pair.join('-'));
      const pending=!contact,y=S.system_top+i*S.system_row;
      c.save();c.fillStyle=pending?theme.BACKGROUND:S.wash;c.fillRect(S.system_left,y,S.system_width,58);
      if(pending){c.strokeStyle=S.reaction_color;c.lineWidth=1.5;c.setLineDash(S.dash);c.strokeRect(S.system_left,y,S.system_width,58);}c.restore();
      text(c,`Pair ${pair.map(i=>i+1).join('–')}`,S.system_left+18,y+29,pending?S.reaction_color:theme.FOREGROUND,S.small_size);
      text(c,`${(contact?.time??v.state.minimum.time).toFixed(2)} s`,S.system_left+S.system_width-18,y+29,theme.MUTED,S.small_size,'right');
    });
  }
  if(s>=2){
    const labels=['Find','Insert','Match','Check'],active=[2,5,8].includes(s)?0:[3,6,9].includes(s)?1:[4,7,10].includes(s)?2:3;
    labels.forEach((label,i)=>{const x=S.system_left+i*103;text(c,label,x,720,i===active?S.reaction_color:theme.MUTED,S.small_size);if(i<3)text(c,'→',x+67,720,theme.MUTED,S.small_size);});
  }
  if(v.checked)text(c,'Separation checked over every interval',S.system_left,652,theme.SAFE,S.small_size);
}

export function drawSci(c:CanvasRenderingContext2D,f:SciFrame){
  c.clearRect(0,0,1600,900);c.save();c.lineCap='round';c.lineJoin='round';
  if(f.kind==='arc')drawArc(c,f);else if(f.kind==='coupling')drawCoupling(c,f);else drawInsertion(c,f);
  c.restore();
}
export function sciAnnotations(f:SciFrame){
  const p:Record<string,Annotation>={},s=f.stage;
  const put=(key:string,x:number,y:number,opacity=1,align:Annotation['align']='left')=>p[key]={x,y,opacity,align};
  if(f.kind==='arc'){
    put('tolerance',S.controls_left,S.arc_frame[1]+theme.SCENE_FRAME.label_inset+theme.SCENE_FRAME.label_size*.65);
    put('gap',S.arc_plot[0],S.arc_plot[1]-S.arc_plot_label_gap);
    const {xr,tickIndex,project}=arcErrorPlot(f);
    put(`arcErrorTick${tickIndex}`,S.arc_plot[0]-S.arc_tick_gap,project(xr[0],-S.arc_error_ticks[tickIndex]).y,1,'right');
  }else if(f.kind==='coupling'){
    const L=timelineLayout(f),cx=L.x(couplingState.contacts[0].time);
    if(s===0)put('isolated',cx+22,L.top-50);
    if(s===1){put('cubicBefore',(L.left+cx)/2,L.top-42,f.eased,'center');put('cubicAfter',(cx+L.left+L.width)/2,L.top-42,f.eased,'center');}
    if(s===2){put('contactConditions',S.panel_left,240);put('tangency',S.panel_left,320);put('acceleration',S.panel_left,425);put('jerk',S.panel_left,515);}
    if(s>=3&&s<6){put('blockOne',S.block_left+24,S.block_top+68);if(s>=4)put('blockTwo',S.block_left+24,S.block_top+S.block_height+S.block_gap+68);}
    if(s===5){put('shared',L.left+L.width/2,L.top+2*L.gap+110,1,'center');put('sharedStates',S.panel_left,620);}
    if(s>=6){put('joint',S.panel_left,235);put('coupled',S.block_left+S.block_width/2,S.block_top+130,1,'center');put('reconstruction',S.panel_left,620);}
    if(s===7){put('reconstructionCaption',S.reconstruction_frame[0]+20,S.reconstruction_frame[1]+30,f.eased);put('missing',S.panel_left,760,f.eased);}
  }else{
    const v=insertionView(f),caption=s<2?'free':s===2?'deepest':v.pending?'insert':v.matching?'match':s<11?'check':s===11?'accepted':'sciName';
    put(caption,S.system_left,225);
    if(s<2)put('freeEquation',S.system_left,345);
    if(s>=3&&![5,8].includes(s))put('matchingSystem',S.system_left,598);
    if(s===2||s===5||s===8)put('minimum',S.system_left,590);
  }
  return p;
}
