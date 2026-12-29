/** Relative-position geometry in the snapshotted website's orthographic camera.
 * Internal theorem source: assets/relative-planarity/. Geometry always comes
 * from assets/relative-example/encounter.json; the planar reveal changes only the camera.
 */
import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {bezierSegments,add,mix,smooth,type Vec} from './model';
import {drawTemplateStill} from './template-still';
import {contactFrame} from './contact-playback';
import {drawContactCallout} from './contact-renderer';
import {relativeScene as scene,relative,position,relativeBezier,contactTime,planePoint,planeNormal,planeBasis,physicalSafetyEnvelope} from './relative-model';
import type {RelativeFrame} from './relative-playback';
const V=theme.RELATIVE_VIEW,S=theme.SCP;
const origin:Vec=[0,0,0];
type Layer={canvas:any;ctx:CanvasRenderingContext2D};
let layerFactory:((w:number,h:number)=>Layer)|undefined,actorLayer:Layer|undefined,sphereLayer:Layer|undefined,bridgeLayer:Layer|undefined;
export function setRelativeLayerFactory(factory:typeof layerFactory){layerFactory=factory;actorLayer=undefined;sphereLayer=undefined;bridgeLayer=undefined;}
function makeLayer(w:number,h:number):Layer{
  if(layerFactory)return layerFactory(w,h);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  return {canvas,ctx:canvas.getContext('2d')!};
}

/** Cached Lambert shading uses the sphere's surface normals, not a flat disk gradient. */
function sphereSurface(){
  if(sphereLayer)return sphereLayer.canvas;
  const size=V.ball_texture_size;
  sphereLayer=makeLayer(size,size);
  const pixels=sphereLayer.ctx.createImageData(size,size);
  const normalize=(p:number[])=>{const length=Math.hypot(...p);return p.map(v=>v/length);};
  const light=normalize(V.ball_light),half=normalize([light[0],light[1],light[2]+1]);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const nx=2*(x+.5)/size-1,ny=2*(y+.5)/size-1,r2=nx*nx+ny*ny;
    if(r2>=1)continue;
    const nz=Math.sqrt(1-r2),diffuse=Math.max(0,nx*light[0]+ny*light[1]+nz*light[2]);
    const specular=V.ball_specular*Math.pow(Math.max(0,nx*half[0]+ny*half[1]+nz*half[2]),V.ball_shininess);
    const shade=Math.min(1,V.ball_ambient+(1-V.ball_ambient)*diffuse+specular),i=4*(y*size+x);
    for(let k=0;k<3;k++)pixels.data[i+k]=mix(V.ball_shadow[k],V.ball_highlight[k],shade);
    pixels.data[i+3]=255*Math.min(1,(1-Math.sqrt(r2))*size/2);
  }
  sphereLayer.ctx.putImageData(pixels,0,0);
  return sphereLayer.canvas;
}
export function relativeViewport(frame:RelativeFrame){
  const view=frame.cornell?theme.CORNELL_RELATIVE:V;
  return {x:mix(S.scene_left,view.frame_left,frame.reframe),y:mix(S.scene_top,view.frame_top,frame.reframe),
    width:mix(S.scene_width,view.frame_width,frame.reframe),height:mix(S.scene_height,view.frame_height,frame.reframe)};
}

export function relativeDrawing(ctx:CanvasRenderingContext2D,frame:RelativeFrame){
  const d=new WebsiteDrawing(ctx);
  const view=frame.cornell?theme.CORNELL_RELATIVE:V;
  const sourceScale=(S.scene_width-4*theme.STILL_VIEW.inset)/theme.COLLISION_VIEW.horizontal_span;
  const sourceOrigin=[S.scene_left+S.scene_width/2,
    S.scene_top+S.scene_height/2+.05*Math.cos(V.elevation)*sourceScale];
  d.width=theme.SLIDE.width;d.height=theme.SLIDE.height;d.center=origin;
  const targetAzimuth=Math.atan2(planeNormal[0],planeNormal[1]);
  const targetElevation=Math.atan2(planeNormal[2],Math.hypot(planeNormal[0],planeNormal[1]));
  // Lower the camera during the plane reveal: parallax separates xy from Pi.
  // All world geometry and physical time remain fixed throughout this move.
  const cameraRotation=frame.contactView??frame.rotation;
  d.azimuth=mix(mix(V.azimuth,V.plane_azimuth,frame.plane),targetAzimuth,cameraRotation);
  d.elevation=mix(mix(V.elevation,V.plane_elevation,frame.plane),targetElevation,cameraRotation);
  // Widen the viewport at the original magnification. Focus on relative space
  // only after the drones have disappeared; their size and grid spacing never
  // grow during the slide-5-to-6 handoff.
  d.scale=mix(sourceScale,V.scale,smooth((frame.shift-V.focus_start)/(1-V.focus_start)));
  d.frameOffset=[mix(sourceOrigin[0],view.origin_x,frame.reframe)-d.width*.5,
    mix(sourceOrigin[1],view.origin_y,frame.reframe)-d.height*.53];
  return d;
}
export function relativeVector(frame:RelativeFrame){
  const tail=position(scene.robots[1],frame.time).map(v=>v*(1-frame.shift)) as Vec;
  return {tail,tip:add(tail,relative(frame.time))};
}
export function relativeContactAnchor(frame:RelativeFrame){
  if(!frame.physicalContact)return relative(contactTime);
  const {tail,tip}=relativeVector(frame);
  return tail.map((v,i)=>(v+tip[i])/2) as Vec;
}
function polygon(ctx:CanvasRenderingContext2D,d:WebsiteDrawing,points:Vec[]){
  ctx.beginPath();points.forEach((p,i)=>{const q=d.project(p);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});ctx.closePath();
}
function circle(ctx:CanvasRenderingContext2D,x:number,y:number,radius:number){
  ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);
}

/** A restrained near-side section; hidden support lines are omitted. */
function greatCircle(d:WebsiteDrawing,a:Vec,b:Vec,opacity:number,flat=0,color=V.ball_color){
  const phase=Math.atan2(d.project(a).depth,d.project(b).depth);
  const points=(start:number)=>Array.from({length:97},(_,i)=>{
    const t=start+i*Math.PI/96;
    return a.map((v,k)=>scene.separation*(v*Math.cos(t)+b[k]*Math.sin(t))) as Vec;
  });
  d.line(points(Math.PI-phase),color,opacity*mix(V.ball_back_ratio,1,flat),
    V.ball_width,flat===1?[]:V.ball_back_dash.map(v=>v*(1-flat)));
  d.line(points(-phase),color,opacity,V.ball_width);
}

/** Exact de Casteljau subdivision at the view's depth boundary. No curve morph. */
function frontCurves(parts:Vec[][],d:WebsiteDrawing){
  const front:Vec[][]=[];
  const split=(part:Vec[],level=0)=>{
    const depth=part.map(p=>d.project(p).depth);
    if(Math.min(...depth)>=-1e-10){front.push(part);return;}
    if(Math.max(...depth)<=0)return;
    if(level===24){if(depth[0]+depth[3]>=0)front.push(part);return;}
    const mid=(a:Vec,b:Vec)=>a.map((v,i)=>(v+b[i])/2) as Vec;
    const [a,b,c,e]=part,ab=mid(a,b),bc=mid(b,c),ce=mid(c,e),abc=mid(ab,bc),bce=mid(bc,ce),m=mid(abc,bce);
    split([a,ab,abc,m],level+1);split([m,bce,ce,e],level+1);
  };
  parts.forEach(p=>split(p));return front;
}
function drawRelativeCurve(ctx:CanvasRenderingContext2D,d:WebsiteDrawing,frame:RelativeFrame){
  const parts=relativeBezier(frame.time),o=d.project(origin),R=scene.separation*d.scale;
  const stroke=(pieces:Vec[][])=>{
    ctx.beginPath();
    for(const part of pieces){
      const [a,b,c,e]=part.map(p=>d.project(p));ctx.moveTo(a.x,a.y);
      ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
    }
    ctx.stroke();
  };
  ctx.save();ctx.strokeStyle=V.curve_color;ctx.lineWidth=V.curve_width;ctx.globalAlpha=frame.trace;
  if(frame.rotation===1){stroke(parts);ctx.restore();return;}
  // All outside-silhouette parts are visible, regardless of their depth.
  ctx.save();ctx.beginPath();ctx.rect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  ctx.moveTo(o.x+R,o.y);
  ctx.arc(o.x,o.y,R,0,2*Math.PI);ctx.clip('evenodd');stroke(parts);ctx.restore();
  // Inside the silhouette, keep the far part legible as a dashed hidden line.
  ctx.save();circle(ctx,o.x,o.y,R);ctx.clip();
  ctx.globalAlpha=frame.trace*mix(V.curve_hidden_opacity,1,frame.rotation);
  ctx.setLineDash(V.curve_hidden_dash.map(v=>v*(1-frame.rotation)));stroke(parts);ctx.restore();
  stroke(frontCurves(parts,d));ctx.restore();
}

function drawGround(d:WebsiteDrawing,frame:RelativeFrame){
  const span=V.grid_span,z=-V.ground_depth*(1-frame.shift),ctx=d.ctx;
  const xmin=-span,xmax=span,ymin=-span,ymax=mix(span,V.grid_front,frame.shift);
  const opacity=1-frame.plane;
  if(!opacity)return;
  // One persistent ground plane bridges both examples. Keep the original grid
  // phase and spacing while the widening frame reveals its outlined edges.
  // It hands over to Pi instead of leaving two competing grids on screen.
  ctx.save();
  polygon(ctx,d,[[xmin,ymin,z],[xmax,ymin,z],[xmax,ymax,z],[xmin,ymax,z]]);
  ctx.globalAlpha=V.grid_fill_opacity*frame.reframe*opacity;ctx.fillStyle=theme.GRID;ctx.fill();
  const lineOpacity=mix(V.grid_source_opacity,V.grid_opacity,frame.reframe)*opacity;
  const width=mix(V.grid_source_width,V.grid_width,frame.reframe);
  for(let k=0,q=-span;q<=xmax+1e-9;k++,q=-span+k*V.grid_step){
    d.line([[q,ymin,z],[q,ymax,z]],theme.GRID,lineOpacity*(k%2?mix(1,V.grid_minor_ratio,frame.ball):1),width);
  }
  for(let k=0,q=-span;q<=ymax+1e-9;k++,q=-span+k*V.grid_step){
    d.line([[xmin,q,z],[xmax,q,z]],theme.GRID,lineOpacity*(k%2?mix(1,V.grid_minor_ratio,frame.ball):1),width);
  }
  d.line([[xmin,ymin,z],[xmax,ymin,z],[xmax,ymax,z],[xmin,ymax,z],[xmin,ymin,z]],
    theme.GRID,V.grid_outline_opacity*opacity,V.grid_outline_width);
  ctx.restore();
}

function drawPreviousExample(ctx:CanvasRenderingContext2D,d:WebsiteDrawing,frame:RelativeFrame){
  if(!frame.bridge)return;
  if(!bridgeLayer){
    bridgeLayer=makeLayer(theme.SLIDE.width*2,theme.SLIDE.height*2);
    const bc=bridgeLayer.ctx;bc.setTransform(2,0,0,2,0,0);bc.translate(S.scene_left,S.scene_top);
    drawTemplateStill(bc,S.scene_width,S.scene_height,{...contactFrame(2),
      elevation:V.elevation,horizontalSpan:theme.COLLISION_VIEW.horizontal_span,
      distanceGuide:true,background:false,grid:false});
  }
  const from=relativeDrawing(null as any,{...frame,reframe:0}).project(origin),to=d.project(origin);
  ctx.save();ctx.globalAlpha=frame.bridge;
  ctx.drawImage(bridgeLayer.canvas,to.x-from.x,to.y-from.y,theme.SLIDE.width,theme.SLIDE.height);ctx.restore();
}

/** Draw only the parts of the plane in view, with the solid sphere occluding it.
 * Inside the sphere silhouette, a plane point is visible precisely when it is
 * on the near half of Pi and outside its radius-R circular section.
 */
function drawPlane(ctx:CanvasRenderingContext2D,d:WebsiteDrawing,frame:RelativeFrame){
  const opacity=frame.plane*(1-frame.rotation);
  if(!opacity)return;
  const corners=[planePoint(V.plane_x_min,V.plane_y_min),planePoint(V.plane_x_max,V.plane_y_min),
    planePoint(V.plane_x_max,V.plane_y_max),planePoint(V.plane_x_min,V.plane_y_max)];
  const o=d.project(origin),radius=scene.separation*d.scale;
  const paint=()=>{
    polygon(ctx,d,corners);ctx.fillStyle=V.plane_color;ctx.globalAlpha=V.plane_fill_opacity*opacity;ctx.fill();
    ctx.strokeStyle=V.plane_color;ctx.lineWidth=V.plane_width;ctx.globalAlpha=V.plane_edge_opacity*opacity;ctx.stroke();
  };
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  ctx.moveTo(o.x+radius,o.y);ctx.arc(o.x,o.y,radius,0,2*Math.PI);ctx.clip('evenodd');
  paint();ctx.restore();
  // Clip the rectangle against the camera's zero-depth line in world space.
  const near:Vec[]=[];
  corners.forEach((p,i)=>{
    const q=corners[(i+1)%corners.length],pd=d.project(p).depth,qd=d.project(q).depth;
    if(pd>=0)near.push(p);
    if((pd>=0)!==(qd>=0)){const t=pd/(pd-qd);near.push(p.map((v,k)=>mix(v,q[k],t)) as Vec);}
  });
  ctx.save();circle(ctx,o.x,o.y,radius);ctx.clip();polygon(ctx,d,near);ctx.clip();
  ctx.beginPath();ctx.rect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  for(let i=0;i<=128;i++){
    const t=i*Math.PI/64,p=d.project(planePoint(scene.separation*Math.cos(t),scene.separation*Math.sin(t)));
    if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
  }
  ctx.closePath();ctx.clip('evenodd');paint();ctx.restore();
}

/** Plain segments without arrowheads; the persistent endpoint dots mark their tips. */
function drawEndpointVectors(d:WebsiteDrawing,frame:RelativeFrame){
  if(!frame.statement)return;
  for(const t of [0,scene.duration]){
    const p=relative(t),q=p.map(v=>v*scene.separation/Math.hypot(...p)) as Vec;
    d.line([origin,q],V.plane_color,V.endpoint_vector_inside_opacity*frame.statement,V.endpoint_vector_width);
    d.line([q,p],V.plane_color,V.endpoint_vector_opacity*frame.statement,V.endpoint_vector_width);
  }
}

/** Project complete circles analytically, using the semester deck's horizontal
 * equator and fixed world-axis meridians. The contact marker represents the
 * tangency of the full spheres, independently of these reference sections.
 */
function drawContactEnvelope(d:WebsiteDrawing,robot:number,frame:RelativeFrame){
  const E=theme.CORNELL_RELATIVE,ctx=d.ctx;
  const {center,radius,axes}=physicalSafetyEnvelope(robot,frame.time,frame.shift),o=d.project(center);
  const contactView=frame.contactView??0;
  const ring=(first:number,second:number,opacity:number,fill=false)=>{
    if(opacity<=0)return;
    const a=d.project(add(center,axes[first])),b=d.project(add(center,axes[second]));
    ctx.save();ctx.beginPath();
    ctx.transform(a.x-o.x,a.y-o.y,b.x-o.x,b.y-o.y,o.x,o.y);
    ctx.arc(0,0,1,0,2*Math.PI);ctx.restore();
    if(fill){ctx.fillStyle=theme.ROBOT_COLORS[robot];ctx.globalAlpha=E.envelope_fill_opacity*(1-contactView);ctx.fill();}
    ctx.strokeStyle=theme.ROBOT_COLORS[robot];ctx.globalAlpha=opacity;
    ctx.lineWidth=E.envelope_width;ctx.stroke();
  };
  ctx.save();
  // At contact, retain only the two bold sphere silhouettes.
  ring(0,2,E.envelope_meridian_opacity*(1-contactView));
  ring(1,2,E.envelope_meridian_opacity*(1-contactView));
  ring(0,1,E.envelope_opacity*(1-contactView),true);
  if(contactView){
    // The full sphere has a circular silhouette in every orthographic view.
    // Facing the motion plane makes the two silhouettes tangent at Contact.
    circle(ctx,o.x,o.y,radius*d.scale);
    ctx.strokeStyle=theme.ROBOT_COLORS[robot];ctx.globalAlpha=E.envelope_opacity*contactView;
    ctx.lineWidth=E.envelope_width;ctx.stroke();
  }
  ctx.restore();
}

function drawPhysicalExample(ctx:CanvasRenderingContext2D,frame:RelativeFrame){
  if(!frame.actors)return;
  if(!actorLayer)actorLayer=makeLayer(theme.SLIDE.width*2,theme.SLIDE.height*2);
  const ac=actorLayer.ctx;ac.setTransform(2,0,0,2,0,0);ac.clearRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  const d=relativeDrawing(ac,frame);
  // Both robots, the connector and exact past paths share physical time. A
  // coordinate change translates the whole frozen configuration, never its shape.
  const offset=position(scene.robots[1],frame.time).map(v=>-v*frame.shift) as Vec;
  scene.robots.forEach((robot,i)=>{
    const path=bezierSegments(robot,frame.physicalTrail?frame.time:scene.duration);
    ac.beginPath();path.forEach((part,j)=>{
      const [a,b,c,e]=part.map(p=>d.project(add(p,offset)));if(j===0)ac.moveTo(a.x,a.y);
      ac.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
    });
    ac.strokeStyle=theme.ROBOT_COLORS[i];ac.lineWidth=V.actor_path_width;
    ac.globalAlpha=V.actor_path_opacity;ac.stroke();ac.globalAlpha=1;
    const p=add(position(robot,frame.time),offset),ground:Vec=[p[0],p[1],-V.ground_depth*(1-frame.shift)];
    d.line([ground,p],theme.GRID,.3,1.2,[4,8]);
    if(frame.contactEnvelopes)drawContactEnvelope(d,i,frame);
    else{
      d.ring(p,scene.separation/2,theme.ROBOT_COLORS[i],V.actor_envelope_opacity);
      d.ring(p,scene.separation/2,theme.ROBOT_COLORS[i],V.actor_envelope_opacity*.65,'xz',false);
      d.ring(p,scene.separation/2,theme.ROBOT_COLORS[i],V.actor_envelope_opacity*.45,'yz',false);
    }
  });
  scene.robots.map((robot,i)=>({robot,i,p:add(position(robot,frame.time),offset)}))
    .sort((a,b)=>d.project(a.p).depth-d.project(b.p).depth).forEach(({robot,i,p})=>{
      const before=position(robot,Math.max(0,frame.time-.03)),ahead=position(robot,Math.min(scene.duration,frame.time+.03));
      d.drone(p,Math.atan2(ahead[1]-before[1],ahead[0]-before[0]),theme.ROBOT_COLORS[i],V.actor_size,frame.time);
    });
  ctx.save();ctx.globalAlpha=frame.actors;ctx.drawImage(actorLayer.canvas,0,0,theme.SLIDE.width,theme.SLIDE.height);ctx.restore();
}

export function drawRelativeScene(ctx:CanvasRenderingContext2D,frame:RelativeFrame,showRadius=true){
  ctx.clearRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  const d=relativeDrawing(ctx,frame),o=d.project(origin),R=scene.separation;
  const viewport=relativeViewport(frame);
  ctx.save();
  ctx.beginPath();ctx.rect(viewport.x,viewport.y,viewport.width,viewport.height);ctx.clip();
  drawGround(d,frame);
  drawPreviousExample(ctx,d,frame);
  drawPhysicalExample(ctx,frame);
  if(frame.ball){
    const sphere=frame.ball*(1-frame.rotation);
    // A sphere has a circular silhouette under this orthographic projection.
    const radius=d.scale*R;
    ctx.globalAlpha=V.ball_surface_opacity*sphere;
    ctx.drawImage(sphereSurface(),o.x-radius,o.y-radius,2*radius,2*radius);
    circle(ctx,o.x,o.y,radius);
    ctx.strokeStyle=V.ball_color;ctx.lineWidth=V.ball_width;
    ctx.globalAlpha=V.ball_edge_opacity*sphere;ctx.stroke();
    greatCircle(d,[1,0,0],[0,1,0],V.ball_equator_opacity*sphere*(1-frame.plane));
    // Reveal the exclusion disk only as the camera turns into Pi.
    const section=Array.from({length:129},(_,i)=>planePoint(R*Math.cos(i*Math.PI/64),R*Math.sin(i*Math.PI/64)));
    polygon(ctx,d,section);
    ctx.fillStyle=V.ball_color;ctx.globalAlpha=V.ball_fill_opacity*frame.rotation;ctx.fill();
    greatCircle(d,planeBasis[0],planeBasis[1],frame.rotation*V.section_opacity,frame.rotation);
  }
  drawPlane(ctx,d,frame);
  drawEndpointVectors(d,frame);
  if(frame.trace)drawRelativeCurve(ctx,d,frame);
  if(frame.ball){
    for(const t of [0,scene.duration]){
      const p=d.project(relative(t));circle(ctx,p.x,p.y,V.endpoint_radius);
      ctx.globalAlpha=frame.ball;ctx.fillStyle=t===0?V.curve_color:theme.BACKGROUND;ctx.fill();
      ctx.strokeStyle=V.curve_color;ctx.lineWidth=V.vector_width;ctx.stroke();
    }
  }
  if(frame.vector){
    const {tail,tip}=relativeVector(frame),a=d.project(tail),b=d.project(tip);
    d.line([tail,tip],V.curve_color,frame.vector,V.vector_width,V.vector_dash);
    const angle=Math.atan2(b.y-a.y,b.x-a.x),head=V.arrow_size;
    ctx.beginPath();ctx.moveTo(b.x-head*Math.cos(angle-V.arrow_angle),b.y-head*Math.sin(angle-V.arrow_angle));
    ctx.lineTo(b.x,b.y);ctx.lineTo(b.x-head*Math.cos(angle+V.arrow_angle),b.y-head*Math.sin(angle+V.arrow_angle));
    ctx.globalAlpha=frame.vector;ctx.strokeStyle=V.curve_color;ctx.lineWidth=V.vector_width;ctx.stroke();
    if(frame.trace){circle(ctx,b.x,b.y,V.tip_radius);ctx.fillStyle=V.curve_color;ctx.fill();}
  }
  if(frame.ball&&showRadius){
    const [ux,uy]=[Math.cos(V.radius_angle),Math.sin(V.radius_angle)],edge=d.scale*R;
    ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(o.x+edge*ux,o.y+edge*uy);
    ctx.globalAlpha=V.radius_opacity*frame.ball;ctx.strokeStyle=V.radius_color;ctx.lineWidth=V.radius_width;
    ctx.setLineDash(V.radius_dash.map(v=>v*(1-frame.rotation)));ctx.stroke();ctx.setLineDash([]);
  }
  if(frame.physicalContact){
    drawContactCallout(ctx,d.project(relativeContactAnchor(frame)),frame.physicalContact);
  }else if(frame.contact){
    const p=d.project(relativeContactAnchor(frame));circle(ctx,p.x,p.y,V.contact_radius);
    ctx.globalAlpha=Math.max(frame.contact,frame.physicalContact??0);ctx.fillStyle=V.contact_color;ctx.fill();
  }
  circle(ctx,o.x,o.y,V.origin_radius);ctx.globalAlpha=frame.shift;ctx.fillStyle=theme.FOREGROUND;ctx.fill();
  ctx.restore();
  if(frame.cornell)return;
  ctx.save();ctx.globalAlpha=theme.SCENE_FRAME.opacity;
  ctx.strokeStyle=theme.SCENE_FRAME.stroke;ctx.lineWidth=theme.SCENE_FRAME.width;
  ctx.strokeRect(viewport.x,viewport.y,viewport.width,viewport.height);ctx.restore();
}

export type Annotation={x:number;y:number;opacity:number;align:'start'|'middle'|'end'};
export function relativeAnnotations(frame:RelativeFrame):Record<string,Annotation>{
  const d=relativeDrawing(null as any,frame),o=d.project(origin);
  const r0=d.project(relative(0)),rT=d.project(relative(scene.duration));
  const {tail,tip}=relativeVector(frame);
  const a=d.project(tail),b=d.project(tip);
  const length=Math.hypot(b.x-a.x,b.y-a.y);
  // The lowest corner on screen lies in front of the sphere, so its label stays clear of it.
  const plane=[planePoint(V.plane_x_min,V.plane_y_min),planePoint(V.plane_x_max,V.plane_y_min),
    planePoint(V.plane_x_max,V.plane_y_max),planePoint(V.plane_x_min,V.plane_y_max)]
    .map(p=>d.project(p)).reduce((a,b)=>b.y>a.y?b:a);
  const contact=d.project(relativeContactAnchor(frame));
  const label=(x:number,y:number,opacity:number,align:Annotation['align']='start')=>({x,y,opacity,align});
  const viewport=relativeViewport(frame),captionY=viewport.y+theme.SCENE_FRAME.label_inset+theme.SCENE_FRAME.label_size*.65;
  // Keep both inset labels through the spatial plane reveal and camera turn.
  // Remove them together only when the camera reaches the final 2D view.
  const spatial=frame.rotation<1?1:0;
  return {
    exampleCaption:label(viewport.x+theme.SCENE_FRAME.label_inset,captionY,frame.example*spatial),
    constraint:label(viewport.x+theme.SCENE_FRAME.label_inset,captionY+V.caption_equation_gap,frame.cornell?1:frame.ball*spatial),
    proposition:label(V.text_x,V.callout_y,frame.cornell?0:frame.statement),
    zero:label(o.x,o.y-V.label_gap,frame.shift*(1-frame.rotation),'middle'),
    // Beside the radius midpoint, on its counter-clockwise side.
    radius:label(o.x+d.scale*scene.separation/2*Math.cos(V.radius_angle)+V.radius_label_gap*Math.sin(V.radius_angle),
      o.y+d.scale*scene.separation/2*Math.sin(V.radius_angle)-V.radius_label_gap*Math.cos(V.radius_angle),frame.ball,'middle'),
    vector:label((a.x+b.x)/2+(b.y-a.y)*V.label_gap/length,
      (a.y+b.y)/2-(b.x-a.x)*V.label_gap/length,frame.vector*(1-(frame.contactView??0)),'middle'),
    start:label(r0.x+V.start_label_dx,r0.y-V.label_gap,frame.ball,'middle'),
    end:label(rT.x+V.label_gap,rT.y+V.end_label_dy,frame.ball),
    plane:label(plane.x+V.plane_label_dx,plane.y+V.label_gap,frame.plane*(1-frame.rotation)),
    contact:label(contact.x,contact.y+V.contact_label_gap,frame.contact,'middle'),
  };
}
