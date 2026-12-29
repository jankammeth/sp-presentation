/** Three stationary figures. Only the shared junction conditions reveal. */
import theme from '../generated/theme.json';
import {controls,jet,rotate,type Point} from './catalogue-model';
import {constructionSketches,constructionReactionTimes,type ConstructionSketch} from './construction-model';
import type {TheoryFrame} from './theory-playback';
import type {Placement} from './theory-renderer';
const S=theme.CONTACT_CONSTRUCTION,C=theme.CONTACT_CATALOGUE;
type XY={x:number;y:number};
export const constructionJunctionOpacity=(f:TheoryFrame)=>f.stage===0?0:f.eased;
export function constructionProjection(sketch:ConstructionSketch,index:number){
  const x=S.centers[index],y=S.center_y,radius=S.radius;
  return {x,y,radius,point:(q:Point):XY=>{const p=rotate(q,sketch.rotation);return {x:x+radius*p[0],y:y-radius*p[1]};}};
}
function stroke(ctx:CanvasRenderingContext2D,a:XY,b:XY,color:string,width:number){
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function drawSketch(ctx:CanvasRenderingContext2D,sketch:ConstructionSketch,index:number){
  const p=constructionProjection(sketch,index),ex=sketch.example;
  const [start,end]=S.time_windows[sketch.kind].map(u=>u*ex.duration);
  ctx.save();
  const left=p.x-S.figure_width/2,pad=S.figure_padding;
  ctx.fillStyle=S.figure_fill;ctx.fillRect(left,S.figure_top,S.figure_width,S.figure_height);
  ctx.beginPath();ctx.rect(left+pad,S.figure_top+pad,S.figure_width-2*pad,S.figure_height-2*pad);ctx.clip();
  ctx.beginPath();ctx.arc(p.x,p.y,p.radius,0,2*Math.PI);
  ctx.fillStyle=C.disk_color;ctx.globalAlpha=S.disk_opacity;ctx.fill();
  ctx.globalAlpha=1;ctx.strokeStyle=C.grid_color;ctx.lineWidth=S.disk_width;ctx.stroke();
  for(const [i,part] of ex.parts.entries()){
    const aTime=Math.max(start,sketch.knots[i]),bTime=Math.min(end,sketch.knots[i+1]);
    if(aTime>=bTime)continue;
    ctx.beginPath();ctx.lineCap='round';
    if(part.kind==='cubic'){
      const [a,b,c,d]=controls(ex,part,(aTime-sketch.knots[i])/part.duration,(bTime-sketch.knots[i])/part.duration).map(p.point);
      ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
      ctx.strokeStyle=C.near_color;ctx.lineWidth=S.curve_width;
    }else{
      const a=p.point(jet(ex,aTime)),b=p.point(jet(ex,bTime));
      const direction=(part.samples!.at(-1)![1]-part.samples![0][1])*ex.flip;
      ctx.arc(p.x,p.y,p.radius,Math.atan2(a.y-p.y,a.x-p.x),Math.atan2(b.y-p.y,b.x-p.x),direction>0);
      ctx.strokeStyle=C.reaction_color;ctx.lineWidth=S.arc_width;
    }
    ctx.stroke();
  }
  for(const t of [start,end]){
    const q=p.point(jet(ex,t));
    ctx.beginPath();ctx.arc(q.x,q.y,S.endpoint_radius,0,2*Math.PI);
    ctx.fillStyle=t===start?S.figure_fill:C.near_color;ctx.fill();
    ctx.strokeStyle=C.near_color;ctx.lineWidth=S.endpoint_width;ctx.stroke();
  }
  for(const t of constructionReactionTimes(sketch,S.arc_arrow_count)){
    const q=p.point(jet(ex,t)),norm=Math.hypot(q.x-p.x,q.y-p.y),length=sketch.kind==='point'?S.point_arrow_length:S.arc_arrow_length;
    const dx=(q.x-p.x)/norm,dy=(q.y-p.y)/norm,tip={x:q.x+length*dx,y:q.y+length*dy};
    stroke(ctx,q,tip,C.reaction_color,S.arrow_width);
    const theta=Math.atan2(dy,dx),head=sketch.kind==='arc'?S.arc_arrow_head:S.arrow_head;
    for(const turn of [-S.arrow_angle,S.arrow_angle])stroke(ctx,tip,{x:tip.x-head*Math.cos(theta+turn),y:tip.y-head*Math.sin(theta+turn)},C.reaction_color,S.arrow_width);
  }
  if(sketch.kind==='point'){
    const q=p.point(jet(ex,sketch.contact.atoms[0]));
    ctx.beginPath();ctx.arc(q.x,q.y,S.contact_radius,0,2*Math.PI);ctx.fillStyle=C.reaction_color;ctx.fill();
  }
  ctx.restore();
  ctx.save();ctx.strokeStyle=S.figure_outline;ctx.lineWidth=S.figure_line_width;
  ctx.strokeRect(left,S.figure_top,S.figure_width,S.figure_height);ctx.restore();
}
export function drawConstruction(ctx:CanvasRenderingContext2D,f:TheoryFrame){
  ctx.clearRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  constructionSketches.forEach((sketch,index)=>drawSketch(ctx,sketch,index));
  ctx.save();ctx.globalAlpha=constructionJunctionOpacity(f);
  const [x,y,w]=S.junction_rule;
  stroke(ctx,{x,y},{x:x+w,y},S.junction_rule_color,S.junction_rule_width);ctx.restore();
}
export function constructionAnnotations(f:TheoryFrame):Record<string,Placement>{
  const labels:Record<string,Placement>={};
  const put=(key:string,x:number,y:number,opacity=1)=>labels[key]={x,y,opacity,align:'center'};
  for(const [i,keys] of [
    ['constructionFreeCaption','constructionFreeLaw'],
    ['constructionPointCaption','constructionPointLaw'],
    ['constructionArcCaption','constructionArcLaw'],
  ].entries()){
    labels[keys[0]]={x:S.centers[i]-S.figure_width/2,y:S.caption_y,opacity:1,align:'left'};
    put(keys[1],S.centers[i],S.law_y);
  }
  const pointIndex=constructionSketches.findIndex(sketch=>sketch.kind==='point');
  const point=constructionSketches[pointIndex],q=constructionProjection(point,pointIndex).point(jet(point.example,point.contact.atoms[0]));
  put('constructionContactTime',q.x+S.contact_label_dx,q.y+S.contact_label_dy);
  const opacity=constructionJunctionOpacity(f);
  for(const [key,position] of [
    ['constructionContinuityCaption',S.continuity_caption],
    ['constructionTangencyCaption',S.tangency_caption],
    ['constructionContinuity',S.continuity_position],
    ['constructionTangency',S.tangency_position],
  ] as const)labels[key]={x:position[0],y:position[1],opacity,align:'left'};
  return labels;
}
