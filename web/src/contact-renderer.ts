import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {drawTemplateStill} from './template-still';
import {drawSCP} from './scp-renderer';
import {scpFrame,finalStage,iterates,lastIteration} from './scp-model';
import {scene,position,contactTime,distance,add,bezierSegments,smooth,mix} from './model';
import type {ContactFrame} from './contact-playback';
const S=theme.SCP,C=theme.CONTACT_REPLAY;
let layerFactory:((w:number,h:number)=>{canvas:any;ctx:CanvasRenderingContext2D})|undefined;
let actorsLayer:{canvas:any;ctx:CanvasRenderingContext2D}|undefined;
export function setContactLayerFactory(factory:typeof layerFactory){layerFactory=factory;actorsLayer=undefined;}
function drawReplay(ctx:CanvasRenderingContext2D,frame:ContactFrame){
  ctx.save();ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  ctx.translate(S.scene_left,S.scene_top);
  drawTemplateStill(ctx,S.scene_width,S.scene_height,{...frame,
    elevation:.55+(Math.PI/2-.55)*frame.camera,
    horizontalSpan:theme.COLLISION_VIEW.horizontal_span,distanceGuide:true});
  ctx.restore();
}

export const distancePoint=(time:number,value=distance(time))=>({
  x:C.frame_left+time/scene.duration*C.frame_width,
  y:C.frame_top+(C.y_max-value)/(C.y_max-C.y_min)*C.frame_height,
});
export function contactAnchor(){
  const d=new WebsiteDrawing(null as any);
  d.width=S.scene_width;d.height=S.scene_height;d.azimuth=-.62;d.elevation=Math.PI/2;
  d.center=[0,0,.65];d.frameOffset=[S.scene_left,S.scene_top-S.scene_height*.03];
  d.scale=(S.scene_width-4*theme.STILL_VIEW.inset)/theme.COLLISION_VIEW.horizontal_span;
  const points=scene.robots.map(robot=>position(robot,contactTime));
  return d.project(add(points[0].map((v,k)=>(v+points[1][k])/2) as [number,number,number],[0,0,.6]));
}
function drawIntro(ctx:CanvasRenderingContext2D,frame:ContactFrame){
  ctx.save();ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  const d=new WebsiteDrawing(ctx),style=smooth(frame.introProgress);
  d.width=S.scene_width;d.height=S.scene_height;d.azimuth=-.62;
  d.elevation=.55+(Math.PI/2-.55)*frame.camera;
  d.scale=(S.scene_width-4*theme.STILL_VIEW.inset)/theme.COLLISION_VIEW.horizontal_span;
  d.center=[0,0,.65];d.frameOffset=[S.scene_left,S.scene_top-S.scene_height*.03];
  const project=(p:number[])=>d.project(add(p as [number,number,number],[0,0,.6]));
  for(let x=-2.3;x<=2.301;x+=.5){
    d.line([[x,-2.3,0],[x,2.3,0]],theme.GRID,mix(S.grid_opacity,.16,style),1);
    d.line([[-2.3,x,0],[2.3,x,0]],theme.GRID,mix(S.grid_opacity,.16,style),1);
  }
  d.line([[-2.3,-2.3,0],[2.3,-2.3,0],[2.3,2.3,0],[-2.3,2.3,0],[-2.3,-2.3,0]],theme.GRID,.23*style,1.4);
  // Both saved curves use the same changing projection. Only stroke opacity
  // hands off their tiny numerical difference; no coefficients are interpolated.
  const saved=iterates[lastIteration];
  for(const [robots,opacity] of [[saved.robots,1-frame.pathHandoff],[scene.robots,frame.pathHandoff]] as const){
    if(opacity===0)continue;
    robots.forEach((robot,i)=>{
      ctx.beginPath();
      bezierSegments(robot).forEach((part,j)=>{
        const [a,b,c,e]=part.map(project);if(j===0)ctx.moveTo(a.x,a.y);
        ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
      });
      ctx.strokeStyle=theme.ROBOT_COLORS[i];ctx.lineWidth=mix(S.path_width,2,style);
      ctx.globalAlpha=opacity*mix(S.path_opacity,.28,style);ctx.stroke();
    });
  }
  if(frame.samples>0)saved.points.forEach((points,i)=>points.forEach(point=>{
    const p=project(point);ctx.beginPath();ctx.arc(p.x,p.y,S.node_radius,0,Math.PI*2);
    ctx.fillStyle=theme.ROBOT_COLORS[i];ctx.globalAlpha=frame.samples;ctx.fill();
  }));
  ctx.globalAlpha=1-frame.samples;
  scene.robots.forEach((robot,i)=>[0,scene.duration].forEach(time=>{
    const p=project(position(robot,time));ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);
    ctx.fillStyle=theme.BACKGROUND;ctx.strokeStyle=theme.ROBOT_COLORS[i];ctx.lineWidth=1.6;ctx.fill();ctx.stroke();
  }));
  ctx.restore();
  if(frame.actors===0)return;
  // Fade only the drones, envelopes and connector, with the identical camera.
  // The transparent actor layer leaves the already rotating trajectories intact.
  if(!actorsLayer){
    const w=theme.SLIDE.width*2,h=theme.SLIDE.height*2;
    if(layerFactory)actorsLayer=layerFactory(w,h);
    else {const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;actorsLayer={canvas,ctx:canvas.getContext('2d')!};}
  }
  const ac=actorsLayer.ctx;ac.setTransform(2,0,0,2,0,0);ac.clearRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  ac.save();ac.translate(S.scene_left,S.scene_top);
  drawTemplateStill(ac,S.scene_width,S.scene_height,{...frame,actorsOnly:true,distanceGuide:true,
    elevation:d.elevation,horizontalSpan:theme.COLLISION_VIEW.horizontal_span});
  ac.restore();ctx.save();ctx.globalAlpha=frame.actors;
  ctx.drawImage(actorsLayer.canvas,0,0,theme.SLIDE.width,theme.SLIDE.height);ctx.restore();
}
export function drawContactScene(ctx:CanvasRenderingContext2D,frame:ContactFrame){
  if(frame.introProgress===0){drawSCP(ctx,scpFrame(finalStage));return;}
  if(frame.introProgress<1){drawIntro(ctx,frame);return;}
  drawReplay(ctx,frame);
  if(!frame.nameContact)return;
  drawContactCallout(ctx,contactAnchor());
}

/** The shared contact marker, leader and tinted label from semester slide 9. */
export function drawContactCallout(ctx:CanvasRenderingContext2D,p:{x:number;y:number},opacity=1){
  const x=p.x+C.contact_label_dx,y=p.y+C.contact_label_dy;
  ctx.save();ctx.strokeStyle=C.highlight_color;ctx.fillStyle=C.highlight_color;ctx.globalAlpha=opacity;
  ctx.lineWidth=C.highlight_width;ctx.beginPath();ctx.arc(p.x,p.y,C.contact_radius,0,Math.PI*2);ctx.stroke();
  const length=Math.hypot(C.contact_label_dx,C.contact_label_dy);
  ctx.beginPath();ctx.moveTo(p.x+C.contact_radius*C.contact_label_dx/length,p.y+C.contact_radius*C.contact_label_dy/length);
  ctx.lineTo(x-C.contact_label_gap,y);ctx.stroke();
  ctx.font=`400 ${C.contact_label_size}px "${theme.MONO_FONT}"`;
  ctx.textBaseline='middle';ctx.textAlign='left';
  const width=ctx.measureText('Contact').width+2*C.contact_label_padding_x;
  const height=C.contact_label_size+2*C.contact_label_padding_y;
  ctx.globalAlpha=opacity*C.contact_label_background_opacity;
  ctx.fillRect(x-C.contact_label_padding_x,y-height/2,width,height);
  ctx.globalAlpha=opacity;ctx.fillText('Contact',x,y);ctx.restore();
}

/** The distance trace stops at the exact same physical time as the scene. */
export function drawContactDistance(ctx:CanvasRenderingContext2D,frame:ContactFrame){
  ctx.clearRect(0,0,C.width,C.height);
  if(frame.actors===0)return;
  const cursor=distancePoint(frame.time),bottom=C.frame_top+C.frame_height;
  ctx.save();ctx.globalAlpha=frame.actors;
  ctx.beginPath();ctx.rect(C.frame_left,C.frame_top,C.frame_width,C.frame_height);ctx.clip();
  ctx.beginPath();
  const sampleStep=scene.duration/C.trace_samples;
  const times=Array.from({length:Math.ceil(frame.time/sampleStep)},(_,i)=>i*sampleStep);
  if(frame.time>=contactTime)times.push(contactTime);
  times.push(frame.time);times.sort((a,b)=>a-b);
  times.forEach((time,i)=>{
    const p=distancePoint(time);if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
  });
  ctx.strokeStyle=C.curve_color;ctx.lineWidth=C.curve_width;ctx.stroke();
  if(!frame.highlightContact||!frame.atContact){
    const p=cursor;
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,bottom);
    ctx.strokeStyle=C.guide_color;ctx.lineWidth=C.threshold_width;
    ctx.setLineDash(C.guide_dash);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(p.x,p.y,C.cursor_radius,0,Math.PI*2);
    ctx.fillStyle=C.curve_color;ctx.fill();
  }
  // Keep just a red point at contact while the live cursor continues.
  if(frame.highlightContact){
    const p=distancePoint(contactTime);
    ctx.beginPath();ctx.arc(p.x,p.y,C.cursor_radius,0,Math.PI*2);
    ctx.fillStyle=C.highlight_color;ctx.fill();
  }
  ctx.restore();
}
