/** Exact two-robot reconstruction in the original camera, with overhead drone glyphs. */
import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {bezierSegments,type Vec} from './model';
import {barycentricScene as scene,barycenter,barycenterRobot,relative,combined,position,duration,count} from './barycentric-model';
import type {BarycentricFrame} from './barycentric-playback';
import type {Robot} from '../vendor/website-math';
const B=theme.BARYCENTRIC;
type Point={x:number;y:number};
type Project=(p:Vec)=>Point;
function projection(origin:number[],scale:number){
  const d=new WebsiteDrawing(null!);d.width=0;d.height=0;d.center=[0,0,0];
  d.frameOffset=[origin[0],origin[1]];d.scale=scale;
  d.azimuth=B.scene_azimuth;d.elevation=B.scene_elevation;
  return (p:Vec)=>d.project(p);
}
export const mainProject:Project=projection(B.origin,B.scale);
function circle(c:CanvasRenderingContext2D,p:Point,r:number,color:string,alpha=1,open=false){
  c.save();c.globalAlpha=alpha;c.beginPath();c.arc(p.x,p.y,r,0,2*Math.PI);
  c.fillStyle=open?theme.BACKGROUND:color;c.fill();c.strokeStyle=color;c.lineWidth=1;c.stroke();c.restore();
}
function line(c:CanvasRenderingContext2D,a:Point,b:Point,color:string,width:number,alpha=1,dash:number[]=[]){
  c.save();c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;
  c.setLineDash(dash);c.lineCap=dash.length?'round':'butt';
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.restore();
}
function arrow(c:CanvasRenderingContext2D,a:Point,b:Point,color:string,head=B.arrow_size){
  line(c,a,b,color,B.vector_width,1,B.relative_dash);const theta=Math.atan2(b.y-a.y,b.x-a.x);
  c.save();c.strokeStyle=color;c.lineWidth=B.vector_width;c.beginPath();
  c.moveTo(b.x-head*Math.cos(theta-.4),b.y-head*Math.sin(theta-.4));c.lineTo(b.x,b.y);
  c.lineTo(b.x-head*Math.cos(theta+.4),b.y-head*Math.sin(theta+.4));c.stroke();c.restore();
}
function curve(c:CanvasRenderingContext2D,robot:Robot,time:number,project:Project,color:string,alpha:number,width=B.path_width,dash:number[]=[]){
  if(!alpha||!time)return;c.save();c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.beginPath();
  c.setLineDash(dash);c.lineCap=dash.length?'round':'butt';
  for(const part of bezierSegments(robot,time)){
    const [a,b,d,e]=part.map(project);c.moveTo(a.x,a.y);c.bezierCurveTo(b.x,b.y,d.x,d.y,e.x,e.y);
  }
  c.stroke();c.restore();
}
function drone(c:CanvasRenderingContext2D,p:Point,t:number){
  const d=new WebsiteDrawing(c);d.width=0;d.height=0;d.center=[0,0,0];
  d.scale=B.glyph_scale;d.frameOffset=[p.x,p.y];d.azimuth=B.glyph_azimuth;d.elevation=B.glyph_elevation;
  d.drone([0,0,0],0,B.trajectory_color,1,t);
}
export function reconstruction(i:number,t:number){
  const b=barycenter(t),offset=relative(t).map(v=>(i===0?.5:-.5)*v) as Vec;
  return {b,offset,tip:b.map((v,k)=>v+offset[k]) as Vec};
}
function legendRows(){
  const [x,y,w,h]=B.frame,left=x+w-B.legend_right_inset,bottom=y+h-B.legend_bottom_inset;
  return [
    {key:'legendCommon',x:left,y:bottom-2*B.legend_row_gap,color:B.common_color,dash:B.barycenter_dash,width:B.barycenter_width},
    {key:'legendRelative',x:left,y:bottom-B.legend_row_gap,color:B.relative_color,dash:B.relative_dash,width:B.vector_width},
    {key:'legendTrajectory',x:left,y:bottom,color:B.trajectory_color,dash:[],width:B.path_width},
  ];
}
function costCallouts(){
  return [
    {key:'commonPart',wash:B.common_cost_wash,color:B.common_color},
    {key:'relativePart',wash:B.relative_cost_wash,color:B.relative_color},
  ];
}
export function barycentricMathColors(f:BarycentricFrame,key:string):Record<string,string>{
  if(f.progress>=1)return {};
  if(f.stage===2&&key==='commonDefinition')return {common:B.common_color};
  if(f.stage===3&&key==='reconstruction')return {common:B.common_color,relative:B.relative_color,trajectory:B.trajectory_color};
  return {};
}
export function drawBarycentricScene(c:CanvasRenderingContext2D,f:BarycentricFrame){
  c.clearRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  const [x,y,w,h]=B.frame;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  if(f.stage<2)for(const t of [0,duration])
    line(c,mainProject(position(combined[0],t)),mainProject(position(combined[1],t)),B.ghost_color,B.keyframe_width,B.keyframe_opacity);
  if(f.stage===0){
    for(const t of [0,duration])combined.forEach(robot=>drone(c,mainProject(position(robot,t)),t));
  }else{
    for(let i=0;i<count;i++){
      const robot=combined[i],color=B.trajectory_color;
      if(f.grey)curve(c,robot,duration,mainProject,B.ghost_color,B.ghost_opacity*f.grey,B.ghost_width);
      if(f.flight)curve(c,robot,f.time,mainProject,color,B.path_opacity*f.flight);
      if(i===f.active)curve(c,robot,f.time,mainProject,color,B.path_opacity);
      for(const t of [0,duration])circle(c,mainProject(position(robot,t)),B.endpoint_radius,i===f.active?color:B.ghost_color,B.endpoint_opacity,t===duration);
    }
    if(f.barycentric){
      curve(c,barycenterRobot,duration,mainProject,B.common_color,B.path_inactive_opacity,B.barycenter_width,B.barycenter_dash);
      curve(c,barycenterRobot,f.time,mainProject,B.common_color,1,B.barycenter_width,B.barycenter_dash);
      if(f.stage<=3)circle(c,mainProject(barycenter(f.time)),B.barycenter_radius,B.common_color);
      for(const t of [0,duration])circle(c,mainProject(barycenter(t)),B.endpoint_radius,B.common_color,1,t===duration);
    }
    if(f.flight)combined.forEach(robot=>drone(c,mainProject(position(robot,f.time)),f.time));
    if(f.active>=0){
      const {b,tip}=reconstruction(f.active,f.time),a=mainProject(b),p=mainProject(tip);
      arrow(c,a,p,B.relative_color);drone(c,p,f.time);
    }
  }
  for(const row of legendRows())line(c,row,{x:row.x+B.legend_line_length,y:row.y},row.color,row.width,1,row.dash);
  c.restore();c.save();c.strokeStyle=theme.SCENE_FRAME.stroke;c.globalAlpha=theme.SCENE_FRAME.opacity;
  c.lineWidth=theme.SCENE_FRAME.width;c.strokeRect(x,y,w,h);c.restore();
  if(f.orthogonal)for(const box of costCallouts()){
    const [left,top,width,height]=box.wash;
    c.save();c.fillStyle=box.color;c.globalAlpha=f.orthogonal*B.cost_fill_opacity;
    c.fillRect(left,top,width,height);
    c.strokeStyle=box.color;c.lineWidth=B.cost_outline_width;c.globalAlpha=f.orthogonal*B.cost_outline_opacity;
    c.strokeRect(left,top,width,height);c.restore();
  }
}
export function barycentricAnnotations(f:BarycentricFrame):Record<string,{x:number;y:number;opacity:number;align:string;color?:string}>{
  const p=(x:number,y:number,opacity:number,align='middle')=>({x,y,opacity,align});
  const start=mainProject(scene.b0 as Vec),end=mainProject(scene.bT as Vec);
  const initialBottom=Math.max(...combined.map(robot=>mainProject(position(robot,0)).y));
  const equation=(y:number,opacity:number)=>p(B.equation_x,y,opacity,'start');
  const data:ReturnType<typeof barycentricAnnotations>={
    frameCaption:p(B.frame[0]+B.frame_caption_dx,B.frame[1]+B.frame_caption_dy,1,'start'),
    startTime:p(start.x,initialBottom+B.keyframe_time_gap,f.stage<2?1:0),
    endTime:p(end.x,end.y+B.keyframe_time_gap,f.stage<2?1:0),
    decompositionHeading:equation(B.decomposition_heading_y,f.stage>=2?1:0),
    commonDefinition:equation(B.common_definition_y,f.stage>=2?1:0),
    relativeDefinition:equation(B.relative_definition_y,f.relativeDefinition),
    reconstructionHeading:equation(B.reconstruction_heading_y,f.reconstructionReveal),
    reconstruction:equation(B.reconstruction_y,f.reconstructionReveal),
    costHeading:equation(B.cost_heading_y,f.orthogonal),
    costDecomposition:equation(B.cost_y,f.orthogonal),
    constraint:p(B.constraint_x,B.cost_y,f.orthogonal,'start'),
  };
  for(const row of legendRows())data[row.key]=p(row.x+B.legend_line_length+B.legend_label_gap,row.y,1,'start');
  for(const box of costCallouts())data[box.key]={...p(box.wash[0]+box.wash[2]/2,B.cost_callout_y,f.orthogonal),color:box.color};
  return data;
}
