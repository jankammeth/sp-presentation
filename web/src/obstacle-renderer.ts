import theme from '../generated/theme.json';
import {cornellCampus} from './cornell-campus';
import {architecture} from '../vendor/building-architecture';
import {buildingLayout} from '../vendor/building-camera';
import {obstacleClip as clip,obstaclePosition,obstacleBeziers,obstacleRouteIntervals,type Vec} from './obstacle-model';
import {orderObstacleScene,type Primitive} from './obstacle-depth';
import type {ObstacleFrame} from './obstacle-playback';
import {drawCornellObstacleCover} from './cornell-obstacle-cover';
import {cornellCorridor} from './cornell-corridor-model';
import {drawCorridorPlots} from './cornell-corridor-renderer';
export {setObstacleLayerFactory} from './cornell-obstacle-cover';
const B=theme.BUILDING_OBSTACLES,C=theme.CORNELL_OBSTACLES,zoom=B.scale/36;
const add=(p:Vec,q:Vec)=>p.map((v,k)=>v+q[k]);
const unitCircle=(n:number)=>Array.from({length:n},(_,i)=>[Math.cos(i*2*Math.PI/n),Math.sin(i*2*Math.PI/n)]);
const rings={24:unitCircle(24),48:unitCircle(48)};
function circle(p:Vec,r:number,u:Vec,v:Vec,n:24|48=48){
  return rings[n].map(([c,s])=>[
    p[0]+r*(u[0]*c+v[0]*s),p[1]+r*(u[1]*c+v[1]*s),p[2]+r*(u[2]*c+v[2]*s),
  ]);
}
function segments(points:Vec[],attributes:string,part:string,closed=false):Primitive[]{
  const lines:Primitive[]=[];
  for(let i=1;i<points.length;i++)lines.push({points:[points[i-1],points[i]],attributes,part});
  if(closed)lines.push({points:[points[points.length-1],points[0]],attributes,part});
  return lines;
}
const stroke=(color:string,width:number,opacity=1)=>`fill="none" stroke="${color}" stroke-width="${width/zoom}" opacity="${opacity}"`;
/** Same dimensions, body panels, motors and rotating blades as WebsiteDrawing.drone. */
export function obstacleDrone(origin:Vec,yaw:number,color:string,time:number):Primitive[]{
  const out:Primitive[]=[],size=B.drone_size,ca=Math.cos(yaw),sa=Math.sin(yaw),dark=theme.CHASSIS;
  const rotate=(p:Vec)=>[ca*p[0]-sa*p[1],sa*p[0]+ca*p[1],p[2]];
  const transform=(p:Vec)=>add(origin,rotate(p).map(x=>x*size));
  const box=(center:Vec,dimensions:Vec,shades:string[])=>{
    const vertices:Vec[]=[];
    for(let z=-1;z<=1;z+=2)for(let y=-1;y<=1;y+=2)for(let x=-1;x<=1;x+=2)vertices.push(transform(center.map((v,k)=>v+[x,y,z][k]*dimensions[k]/2)));
    const normals=[[0,0,-1],[0,-1,0],[0,1,0],[-1,0,0],[1,0,0],[0,0,1]];
    [[0,1,3,2],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3],[4,6,7,5]].forEach((indices,i)=>out.push({points:indices.map(k=>vertices[k]),normal:rotate(normals[i]),attributes:`fill="${shades[Math.min(i,shades.length-1)]}"`,part:'drone',opaque:true}));
  };
  box([0,0,-.005],[.5,.038,.035],dark);box([0,0,-.005],[.038,.5,.035],dark);
  box([0,0,.022],[.235,.16,.07],theme.SHELL);box([.008,0,.065],[.17,.118,.016],[color]);
  box([.126,0,.016],[.027,.055,.032],dark);
  const motors:Vec[]=[[.25,0,.012],[-.25,0,.012],[0,.25,.012],[0,-.25,.012]];
  motors.forEach(p=>box(p,[.058,.058,.052],dark));
  motors.forEach((motor,i)=>{
    const center=transform(add(motor,[0,0,.031])),angle=time*55+i*Math.PI/2;
    const ring=circle(center,.13*size,[1,0,0],[0,1,0]);
    out.push({points:ring,normal:[0,0,1],attributes:`fill="${dark[4]}" opacity=".051"`,part:'drone'});
    out.push(...segments(ring,stroke(dark[4],.7,.34),'drone',true));
    const blade=[Math.cos(angle)*.125*size,Math.sin(angle)*.125*size,0];
    out.push(...segments([add(center,blade),add(center,blade.map(x=>-x))],stroke(dark[3],1,.7),'drone'));
  });
  const led=transform([.086,0,.074]);
  out.push({points:[[-.008,-.008,0],[.008,-.008,0],[.008,.008,0],[-.008,.008,0]].map(p=>add(led,p)),normal:[0,0,1],attributes:`fill="${theme.SHELL[5]}"`,part:'drone'});
  return out;
}
export function obstacleProjection(progress:number,cornell=false){
  const source=buildingLayout(progress+(cornell?C.camera_start:0));
  if(cornell){
    const ca=Math.cos(source.azimuth),sa=Math.sin(source.azimuth);
    const ce=Math.cos(C.camera_elevation),se=Math.sin(C.camera_elevation);
    const direction=[sa*ce,ca*ce,se];
    return {...source,direction,project:(p:Vec)=>[
      B.origin[0]+B.scale*(ca*p[0]-sa*p[1]),B.origin[1]+B.scale*(se*(sa*p[0]+ca*p[1])-ce*p[2]),
    ]};
  }
  return {...source,project:(p:Vec)=>{const q=source.project(p);return [B.origin[0]+(q[0]-160)*zoom,B.origin[1]+(q[1]-255)*zoom];}};
}
export function obstaclePrimitives(f:ObstacleFrame,denseCover=false){
  const scene=denseCover?cornellCorridor:clip;
  const layout=obstacleProjection(f.cameraProgress,denseCover),ca=Math.cos(layout.azimuth),sa=Math.sin(layout.azimuth),se=layout.direction[2],ce=Math.hypot(layout.direction[0],layout.direction[1]);
  const right=[ca,-sa,0],up=[-sa*se,-ca*se,ce],moving:Primitive[]=[];
  if(f.coverOpacity&&!denseCover)for(const sphere of clip.obstacles){
    for(const [u,v] of [[right,up],[[1,0,0],[0,1,0]],[[1,0,0],[0,0,1]],[[0,1,0],[0,0,1]]])moving.push(...segments(circle(sphere.center,sphere.radius,u,v),stroke(B.cover_color,B.cover_width,f.coverOpacity),'sphere',true));
  }
  if(denseCover?f.cue>0:!!f.routeOpacity)scene.robots.forEach((robot,i)=>{
    if(denseCover){
      const routes=obstacleRouteIntervals(robot,f.time);
      for(const kind of ['remaining','trace'] as const){
        const green=i===cornellCorridor.boundedRobot,color=green?(kind==='trace'?C.green:C.green_remaining):(kind==='trace'?C.trace_color:C.remaining_color),width=green?(kind==='trace'?C.green_trace_width:C.green_remaining_width):(kind==='trace'?C.trace_width:C.remaining_width);
        for(const piece of routes[kind])moving.push({points:piece.points,bezier:true,attributes:stroke(color,width),part:'route',routeKind:kind,strokeWidth:width,robot:i});
      }
    }else for(const [end,alpha] of [[clip.duration,B.ghost_opacity],[f.time,B.path_opacity]])for(const piece of obstacleBeziers(robot,end))moving.push({points:piece.points,bezier:true,attributes:stroke(B.path_color,B.path_width,alpha*f.routeOpacity),part:'route'});
    for(const t of [0,clip.duration]){
      const p=obstaclePosition(robot,t),points=circle(p,3.5/B.scale,right,up,24);
      const color=denseCover?(i===cornellCorridor.boundedRobot?C.green:(t===0||f.time===clip.duration?C.trace_color:C.remaining_color)):B.path_color;
      moving.push({points,normal:layout.direction,attributes:`fill="${t===0?color:theme.BACKGROUND}"`,part:'endpoint'});
      moving.push(...segments(points,stroke(color,1.2),'endpoint',true));
    }
  });
  if(!denseCover||f.cue>0)scene.robots.forEach((robot,i)=>{
    const p=obstaclePosition(robot,f.time),velocity=obstaclePosition(robot,f.time,1);
    // At a zero-speed endpoint, take the limiting tangent so heading is continuous.
    const tangent=Math.hypot(...velocity)>1e-8?velocity:obstaclePosition(robot,f.time===0?1e-4:clip.duration-1e-4,1);
    const safety=circle(p,clip.robotRadius,right,up,48);
    const color=denseCover&&i===cornellCorridor.boundedRobot?C.green:theme.ROBOT_COLORS[i % theme.ROBOT_COLORS.length];
    moving.push(...segments(safety,stroke(color,B.safety_width,B.safety_opacity),'safety',true));
    moving.push(...obstacleDrone(p,Math.atan2(tangent[1],tangent[0]),color,f.time));
  });
  return orderObstacleScene(denseCover?cornellCampus:architecture(clip),moving,layout.direction);
}
const materialCache=new Map<string,{fill?:string;stroke?:string;width:number;opacity:number}>();
function material(attributes:string){
  const cached=materialCache.get(attributes);if(cached)return cached;
  const attr=Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
  if(attr.class==='versatility-building-shadow'){attr.fill=B.shadow_color;attr.opacity=String(B.shadow_opacity);}
  const palette=B.architecture_colors as Record<string,string>;
  const result={fill:attr.fill&&attr.fill!=='none'?palette[attr.fill]??attr.fill:undefined,
    stroke:attr.stroke&&attr.stroke!=='none'?palette[attr.stroke]??attr.stroke:undefined,
    width:Number(attr['stroke-width']??1)*zoom,opacity:Number(attr.opacity??1)};
  // Fade values vary continuously; avoid retaining an entire presentation's frames.
  if(materialCache.size>512)materialCache.clear();materialCache.set(attributes,result);return result;
}
function appendPath(ctx:CanvasRenderingContext2D,p:Primitive,project:(p:Vec)=>number[]){
  const pts=p.points,a=project(pts[0]);
  ctx.moveTo(a[0],a[1]);
  if(p.bezier){
    const b=project(pts[1]),c=project(pts[2]),d=project(pts[3]);
    ctx.bezierCurveTo(b[0],b[1],c[0],c[1],d[0],d[1]);
  }else{
    for(let k=1;k<pts.length;k++){const b=project(pts[k]);ctx.lineTo(b[0],b[1]);}
    if(p.normal)ctx.closePath();
  }
}
function paintPrimitive(ctx:CanvasRenderingContext2D,p:Primitive,project:(p:Vec)=>number[]){
  const attr=material(p.attributes);
  ctx.beginPath();appendPath(ctx,p,project);
  ctx.globalAlpha=attr.opacity;
  if(attr.fill){ctx.fillStyle=attr.fill;ctx.fill();}
  if(attr.stroke){ctx.strokeStyle=attr.stroke;ctx.lineWidth=attr.width;ctx.stroke();}
  ctx.globalAlpha=1;
}
export function drawObstacles(ctx:CanvasRenderingContext2D,f:ObstacleFrame,denseCover=false){
  ctx.clearRect(0,0,1600,900);ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,1600,900);
  const [x,y,w,h]=B.frame,layout=obstacleProjection(f.cameraProgress,denseCover);
  ctx.save();if(denseCover){const [scale,dx,dy]=C.scene_transform;ctx.translate(dx,dy);ctx.scale(scale,scale);}
  ctx.beginPath();ctx.rect(...(denseCover?C.scene_clip:B.frame) as [number,number,number,number]);ctx.clip();ctx.lineJoin='round';ctx.lineCap='round';
  const primitives=obstaclePrimitives(f,denseCover);
  for(let i=0;i<primitives.length;i++){
    const p=primitives[i];
    if(denseCover&&!p.normal&&(p.bezier||p.points.length===2)){
      const attr=material(p.attributes);ctx.beginPath();
      let next:Primitive|undefined=p;
      while(next&&!next.normal&&(next.bezier||next.points.length===2)&&next.attributes===p.attributes){
        appendPath(ctx,next,layout.project);
        next=primitives[++i];
      }
      i--;ctx.globalAlpha=attr.opacity;if(attr.stroke){ctx.strokeStyle=attr.stroke;ctx.lineWidth=attr.width;ctx.stroke();}ctx.globalAlpha=1;
    }else paintPrimitive(ctx,p,layout.project);
  }
  const backend=denseCover?drawCornellObstacleCover(ctx,layout,primitives,f.coverOpacity):'canvas';
  ctx.restore();
  if(denseCover){if(f.cue>0){drawCorridorPlots(ctx,f.time);}return backend;}
  ctx.font=`300 ${B.small_size}px "${theme.SANS_FONT}"`;ctx.fillStyle=theme.MUTED;ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText('4 robots',x+28,y+31);ctx.textAlign='right';ctx.fillText(`t = ${f.time.toFixed(2)} s`,x+w-28,y+31);
  return backend;
}
