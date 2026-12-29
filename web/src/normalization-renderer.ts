import theme from '../generated/theme.json';
import {mix,smooth,type Vec} from './model';
import {planar,rotate,orientationAngle,scene,relative,relativeBezier,contactTime,normalizedBezier,normalizedEndpoints,type Point} from './normalization-model';
import {drawRelativeScene,relativeAnnotations,type Annotation} from './relative-renderer';
import {relativeFrame} from './relative-playback';
import type {NormalizationFrame} from './normalization-playback';
const V=theme.RELATIVE_VIEW,N=theme.NORMALIZATION;
const origin={x:V.origin_x,y:V.origin_y};
export function normalizationProjection(frame:NormalizationFrame){
  const scale=mix(V.scale,N.unit_radius,frame.length)/mix(1,scene.separation,frame.length);
  const angle=orientationAngle*frame.rotation,tilt=Math.cos(Math.PI*frame.flip);
  const point=(p:Point)=>{const q=rotate(p,angle);return {x:origin.x+q[0]*scale,y:origin.y-q[1]*scale*tilt};};
  return {point,world:(p:Vec)=>point(planar(p)),radius:scene.separation*scale,scale,tilt};
}
function line(ctx:CanvasRenderingContext2D,a:{x:number;y:number},b:{x:number;y:number},color:string,opacity:number,width:number){
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.globalAlpha=opacity;ctx.lineWidth=width;ctx.stroke();
}
function dot(ctx:CanvasRenderingContext2D,p:{x:number;y:number},radius:number){ctx.beginPath();ctx.arc(p.x,p.y,radius,0,2*Math.PI);}
const cuePoint=([x,y]:Point)=>({x:origin.x+N.unit_radius*x,y:origin.y-N.unit_radius*y});
const cueEnd=cuePoint(normalizedEndpoints.final);
const cueMirror=(p:{x:number;y:number})=>({x:p.x,y:2*origin.y-p.y});
function drawReflectionCue(ctx:CanvasRenderingContext2D,opacity:number){
  if(!opacity)return;
  ctx.save();ctx.beginPath();
  // Reflect the exact normalized Bézier controls. Only opacity changes.
  for(const piece of normalizedBezier()){
    const [a,b,c,d]=piece.map(p=>cueMirror(cuePoint(p)));
    ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
  }
  ctx.strokeStyle=N.reflection_ghost_color;ctx.lineWidth=V.curve_width;
  ctx.globalAlpha=opacity*N.reflection_ghost_opacity;ctx.stroke();
  const below=cueMirror(cueEnd);
  dot(ctx,below,V.endpoint_radius);ctx.fillStyle=theme.BACKGROUND;ctx.fill();ctx.stroke();
  ctx.restore();
}
/** Fixed target-unit grid: one major cell is the final unit radius.
 * It is a guide to the destination coordinates during the size transition,
 * not an assertion of physical coordinates at intermediate display scales.
 */
export function normalizationGrid(){
  const step=N.unit_radius/N.grid_subdivisions;
  const left=V.frame_left,right=left+V.frame_width,top=V.frame_top,bottom=top+V.frame_height;
  const lines:{a:{x:number;y:number};b:{x:number;y:number};major:boolean}[]=[];
  for(let i=Math.ceil((left-origin.x)/step);i<=(right-origin.x)/step;i++){
    const x=origin.x+i*step;lines.push({a:{x,y:top},b:{x,y:bottom},major:i%N.grid_subdivisions===0});
  }
  for(let i=Math.ceil((top-origin.y)/step);i<=(bottom-origin.y)/step;i++){
    const y=origin.y+i*step;lines.push({a:{x:left,y},b:{x:right,y},major:i%N.grid_subdivisions===0});
  }
  return lines;
}
/** Allowed final endpoints: upper half-plane outside the open unit disk. */
export function drawEndpointDomain(ctx:CanvasRenderingContext2D,center:{x:number;y:number},radius:number,opacity=1){
  if(!opacity)return;
  ctx.save();ctx.beginPath();ctx.rect(V.frame_left,V.frame_top,V.frame_width,center.y-V.frame_top);ctx.clip();
  ctx.beginPath();ctx.rect(V.frame_left,V.frame_top,V.frame_width,center.y-V.frame_top);
  ctx.moveTo(center.x+radius,center.y);ctx.arc(center.x,center.y,radius,0,2*Math.PI);
  ctx.fillStyle=N.domain_color;ctx.globalAlpha=N.domain_opacity*opacity;ctx.fill('evenodd');ctx.restore();
}
export function drawNormalization(ctx:CanvasRenderingContext2D,frame:NormalizationFrame,content={trajectoryOpacity:1,endpoints:true,showRadius:false}){
  if(frame.stage===0){drawRelativeScene(ctx,relativeFrame(4),content.showRadius);return;}
  ctx.clearRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  const d=normalizationProjection(frame),R=d.radius;
  ctx.save();ctx.beginPath();ctx.rect(V.frame_left,V.frame_top,V.frame_width,V.frame_height);ctx.clip();
  drawEndpointDomain(ctx,origin,R,frame.endpoints);
  for(const {a,b,major} of normalizationGrid())line(ctx,a,b,N.axis_color,
    (major?N.grid_major_opacity:N.grid_minor_opacity)*frame.grid,N.grid_width);
  if(frame.axes){
    const extent=N.unit_radius*N.axis_extent,alpha=N.axis_opacity*frame.axes;
    line(ctx,{x:origin.x-extent,y:origin.y},{x:origin.x+extent,y:origin.y},N.axis_color,alpha,N.axis_width);
    line(ctx,{x:origin.x,y:origin.y+R*1.2},{x:origin.x,y:origin.y-extent*.7},N.axis_color,alpha,N.axis_width);
    for(const [x,y,angle] of [[origin.x+extent,origin.y,0],[origin.x,origin.y-extent*.7,-Math.PI/2]]){
      line(ctx,{x:x-N.axis_head*Math.cos(angle-.5),y:y-N.axis_head*Math.sin(angle-.5)},{x,y},N.axis_color,alpha,N.axis_width);
      line(ctx,{x:x-N.axis_head*Math.cos(angle+.5),y:y-N.axis_head*Math.sin(angle+.5)},{x,y},N.axis_color,alpha,N.axis_width);
    }
  }
  // A flip, if needed, turns the entire plane in 3D; the ellipse is its view.
  ctx.beginPath();ctx.ellipse(origin.x,origin.y,R,Math.max(.001,R*Math.abs(d.tilt)),0,0,2*Math.PI);
  ctx.fillStyle=V.ball_color;ctx.globalAlpha=V.ball_fill_opacity;ctx.fill();
  ctx.strokeStyle=V.ball_color;ctx.lineWidth=V.ball_width;ctx.globalAlpha=V.section_opacity;ctx.stroke();
  drawReflectionCue(ctx,frame.reflectionCue);
  for(const t of [0,scene.duration]){
    const p=relative(t),q=p.map(v=>v*scene.separation/Math.hypot(...p)) as Vec;
    line(ctx,origin,d.world(q),V.plane_color,V.endpoint_vector_inside_opacity*(1-frame.entered),V.endpoint_vector_width);
    line(ctx,d.world(q),d.world(p),V.plane_color,V.endpoint_vector_opacity*(1-frame.entered),V.endpoint_vector_width);
  }
  ctx.beginPath();for(const piece of relativeBezier()){
    const [a,b,c,e]=piece.map(d.world);ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
  }
  ctx.globalAlpha=content.trajectoryOpacity;ctx.strokeStyle=V.curve_color;ctx.lineWidth=V.curve_width;ctx.stroke();
  if(content.endpoints)for(const t of [0,scene.duration]){
    dot(ctx,d.world(relative(t)),V.endpoint_radius);ctx.fillStyle=t===0?V.curve_color:theme.BACKGROUND;ctx.fill();
    ctx.strokeStyle=V.curve_color;ctx.lineWidth=V.vector_width;ctx.stroke();
  }
  if(content.showRadius){
    const radiusEdge=d.point([scene.separation*Math.cos(-V.radius_angle),scene.separation*Math.sin(-V.radius_angle)]);
    line(ctx,origin,radiusEdge,V.radius_color,V.radius_opacity,V.radius_width);
  }
  dot(ctx,d.world(relative(contactTime)),V.contact_radius);ctx.globalAlpha=content.trajectoryOpacity;ctx.fillStyle=V.contact_color;ctx.fill();
  dot(ctx,origin,V.origin_radius);ctx.globalAlpha=1;ctx.fillStyle=theme.FOREGROUND;ctx.fill();
  ctx.restore();
  ctx.save();ctx.globalAlpha=theme.SCENE_FRAME.opacity;ctx.strokeStyle=theme.SCENE_FRAME.stroke;ctx.lineWidth=theme.SCENE_FRAME.width;
  ctx.strokeRect(V.frame_left,V.frame_top,V.frame_width,V.frame_height);ctx.restore();
}
export function normalizationAnnotations(frame:NormalizationFrame,showRadius=false):Record<string,Annotation>{
  const old=relativeAnnotations(relativeFrame(4)),d=normalizationProjection(frame);
  const start=d.world(relative(0)),end=d.world(relative(scene.duration)),contact=d.world(relative(contactTime));
  const label=(x:number,y:number,opacity:number,align:Annotation['align']='middle')=>({x,y,opacity,align});
  const aligned=smooth((frame.rotation-.75)/.25);
  const startLabel={x:mix(old.start.x,start.x+N.initial_label_dx*aligned,frame.entered),
    y:mix(old.start.y,start.y-N.endpoint_gap*(1-aligned),frame.entered)};
  const endLength=Math.hypot(end.x-origin.x,end.y-origin.y);
  const endLabel={x:mix(old.end.x,end.x+N.end_label_radial_x*(end.x-origin.x)/endLength-N.end_label_center,frame.entered),
    y:mix(old.end.y,end.y+N.end_label_radial_y*(end.y-origin.y)/endLength,frame.entered)};
  const radius=d.point([scene.separation/2*Math.cos(-V.radius_angle),scene.separation/2*Math.sin(-V.radius_angle)]);
  const angle=V.radius_angle-orientationAngle*frame.rotation;
  const radiusLabel={x:radius.x+V.radius_label_gap*Math.sin(angle),y:radius.y-V.radius_label_gap*Math.cos(angle)};
  const contactLabel={x:contact.x+N.contact_label_radial_x*(contact.x-origin.x)/d.radius*frame.entered,
    y:mix(old.contact.y,contact.y+V.contact_label_gap*(contact.y-origin.y)/d.radius,frame.entered)};
  const endpointOpacity=1-frame.endpoints,changed=frame.time;
  return {
    proposition:{...old.proposition,opacity:1-frame.entered},
    zero:label(origin.x,origin.y-V.label_gap,0),
    radius:label(radiusLabel.x,radiusLabel.y,showRadius?1-frame.length:0),unit:label(radiusLabel.x,radiusLabel.y,showRadius?frame.length:0),
    start:label(startLabel.x,startLabel.y,(1-frame.length)*endpointOpacity),
    end:label(endLabel.x,endLabel.y,(1-frame.length)*endpointOpacity,'start'),
    scaledStart:label(startLabel.x,startLabel.y,changed*(1-frame.omitHats)*endpointOpacity),
    scaledEnd:label(endLabel.x,endLabel.y,changed*(1-frame.omitHats)*endpointOpacity,'start'),
    // Settle onto the same anchors as the coordinate labels revealed next.
    normalizedStart:label(mix(startLabel.x,start.x,aligned),mix(startLabel.y,start.y+N.coordinate_gap,aligned),frame.omitHats*endpointOpacity),
    normalizedEnd:label(end.x-N.endpoint_gap,end.y,frame.omitHats*endpointOpacity*(1-frame.reflectionCue),'end'),
    reflectionAbove:label(cueEnd.x-N.reflection_label_offset_x,cueEnd.y-N.reflection_label_gap,frame.reflectionCue),
    reflectionBelow:label(cueEnd.x-N.reflection_label_offset_x,2*origin.y-cueEnd.y+N.reflection_label_gap,frame.reflectionCue),
    initial:label(start.x,start.y+N.coordinate_gap,frame.endpoints),
    terminal:label(end.x-N.endpoint_gap,end.y,frame.endpoints,'end'),
    contact:label(contactLabel.x,contactLabel.y,1-frame.endpoints),
  };
}
