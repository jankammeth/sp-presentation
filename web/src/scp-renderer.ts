import theme from '../generated/theme.json';
import {WebsiteDrawing,type Vec} from '../vendor/website-drawing';
import {drawEncounterFrame} from './template-still';
import {collisionFrame,collisionSeconds} from './collision-playback';
import {bezierSegments,add} from './model';
import {scp,iterates,transitionGeometry,safetyGuides,focusNode,nodeReveal,type SCPFrame} from './scp-model';
import type {Robot} from '../vendor/website-math';
const S=theme.SCP;
type Point={x:number;y:number};
const color=(i:number)=>theme.ROBOT_COLORS[i];
const v=(a:number[])=>a as Vec;
function segment(ctx:CanvasRenderingContext2D,a:Point,b:Point,c:string,width:number,alpha:number){
  ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
  ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();ctx.restore();
}
function disk(ctx:CanvasRenderingContext2D,p:Point,r:number){ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);}

export function drawSCP(ctx:CanvasRenderingContext2D,frame:SCPFrame){
  ctx.save();ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  // Preserve the previous scene's source pose exactly on entry.
  const sourceFrame=()=>{
    if(sourceLayer)return sourceLayer;
    const f=collisionFrame(collisionSeconds),layer=makeLayer(theme.SLIDE.width*2,theme.SLIDE.height*2);
    if(layer){layer.ctx.scale(2,2);drawEncounterFrame(layer.ctx,f);}
    sourceLayer=layer;return layer;
  };
  if(frame.stage===0){
    const layer=sourceFrame();if(layer)ctx.drawImage(layer.canvas,0,0,theme.SLIDE.width,theme.SLIDE.height);
    ctx.restore();return;
  }
  const d=new WebsiteDrawing(ctx);d.width=S.scene_width;d.height=S.scene_height;
  d.azimuth=-.62;d.elevation=Math.PI/2;d.scale=(S.scene_width-4*theme.STILL_VIEW.inset)/theme.COLLISION_VIEW.horizontal_span;
  d.center=[0,0,.65];d.frameOffset=[S.scene_left,S.scene_top-S.scene_height*.03];
  const project=(p:number[])=>d.project(add(v(p),[0,0,.6]));
  const geometry=transitionGeometry(frame);
  ctx.save();
  // Quiet ground plane lets the constraint arc and points carry the explanation.
  for(let x=-2.3;x<=2.301;x+=.5){
    segment(ctx,d.project([x,-2.3,0]),d.project([x,2.3,0]),theme.GRID,1,S.grid_opacity);
    segment(ctx,d.project([-2.3,x,0]),d.project([2.3,x,0]),theme.GRID,1,S.grid_opacity);
  }
  const points=geometry.points.map(path=>path.map(project));
  // Only the central same-time pair carries the geometric construction.
  safetyGuides(geometry,focusNode).forEach(({center,normal,anchor,tangent},i)=>{
    const start=project(center),end=project(anchor);
    const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
    // Small facing sectors retain the true R/2 radius, with no vector label.
    if(frame.circles>0){
      ctx.save();ctx.beginPath();
      for(let j=0;j<=S.arc_samples;j++){
        const angle=-S.arc_half_angle+2*S.arc_half_angle*j/S.arc_samples;
        const p=project(center.map((x,k)=>x+scp.separation/2*(normal[k]*Math.cos(angle)+tangent[k]*Math.sin(angle))));
        if(j===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
      }
      ctx.strokeStyle=color(i);ctx.lineWidth=S.circle_width;
      ctx.globalAlpha=frame.circles*S.circle_opacity;ctx.stroke();
      ctx.closePath();ctx.fillStyle=color(i);
      ctx.globalAlpha=frame.circles*S.circle_fill_opacity;ctx.fill();ctx.restore();
    }
    if(frame.planes>0){
      const reveal=frame.planeReveal*frame.planes;
      // Shade toward the owning disc, as in the earlier supporting-plane view.
      const at=(along:number,away:number)=>project(anchor.map((x,k)=>x+along*tangent[k]-away*normal[k]));
      const span=S.halfplane_span;
      const a=at(-span,0),b=at(span,0),c=at(span,S.halfplane_depth),e=at(-span,S.halfplane_depth);
      const shade=frame.boundaryBase+(1-frame.boundaryBase)*frame.refit;
      ctx.save();ctx.globalAlpha=reveal*S.halfplane_opacity*shade;
      ctx.beginPath();ctx.moveTo(a.x,a.y);[b,c,e].forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();ctx.fillStyle=color(i);ctx.fill();
      ctx.restore();
      // The dim-and-retrace cue does not change any archived geometry.
      const tip={x:a.x+(b.x-a.x)*frame.refit,y:a.y+(b.y-a.y)*frame.refit};
      segment(ctx,a,tip,color(i),S.halfplane_width,reveal*S.halfplane_line_opacity);
      segment(ctx,tip,b,color(i),S.halfplane_width,reveal*S.halfplane_line_opacity*frame.boundaryBase);
      segment(ctx,start,end,color(i),S.normal_width,reveal);
      const ux=dx/length,uy=dy/length,h=S.normal_head;
      for(const sign of [-1,1])segment(ctx,end,{x:end.x-h*ux+sign*h*.45*uy,y:end.y-h*uy-sign*h*.45*ux},color(i),S.normal_width,reveal);
    }
  });
  const path=(robot:Robot,i:number,alpha:number,dashed=false)=>{
    ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();
    bezierSegments(robot).forEach((part,j)=>{const [a,b,c,e]=part.map(project);if(!j)ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);});
    ctx.strokeStyle=color(i);ctx.lineWidth=S.path_width;ctx.setLineDash(dashed?[3,5]:[]);ctx.stroke();ctx.restore();
  };
  // During the optimization-step tween, a fixed old curve remains as spatial context.
  if(frame.updating)iterates[frame.previous].robots.forEach((r,i)=>path(r,i,S.ghost_opacity*(1-frame.refit),true));
  geometry.robots.forEach((r,i)=>path(r,i,.34+(S.path_opacity-.34)*frame.droneFade));
  if(frame.nodes>0)points.forEach((path,i)=>path.forEach((p,j)=>{
    const reveal=nodeReveal(frame.nodes,j);if(reveal<=0)return;
    ctx.save();ctx.globalAlpha=reveal;disk(ctx,p,S.node_radius);
    ctx.fillStyle=color(i);ctx.fill();ctx.restore();
  }));
  ctx.restore();
  if(frame.droneFade<1){
    const layer=sourceFrame();ctx.globalAlpha=1-frame.droneFade;
    if(layer)ctx.drawImage(layer.canvas,0,0,theme.SLIDE.width,theme.SLIDE.height);
  }
  ctx.restore();

}
// Canvas layer adapter for browser and deterministic low-quality/film rendering.
let sourceLayer:{canvas:any;ctx:CanvasRenderingContext2D}|undefined;
let layerFactory:((w:number,h:number)=>{canvas:any;ctx:CanvasRenderingContext2D})|undefined;
export function setSCPLayerFactory(factory:typeof layerFactory){layerFactory=factory;sourceLayer=undefined;}
function makeLayer(w:number,h:number){
  if(layerFactory)return layerFactory(w,h);
  if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return {canvas,ctx:canvas.getContext('2d')!};}
  return undefined;
}
