import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {drawContactScaling} from './contact-scaling-renderer';
import {drawScene as drawHelix} from './title-renderer';
import {spatial,contacts,position,bezierSegments,raised,separation,spatialDistances,helix,timing} from './finale-model';
import {drawHelixScaling} from './helix-scaling-renderer';
import {physicalTime,type FinaleFrame} from './finale-playback';
import {largeFleetReplay} from './large-fleet-media';
import {type Vec} from './model';
const F=theme.FINALE;
type Box=number[];
export type FinaleResources={sprites:any[];layer:any;largeFrame?:()=>any;scalingLabels?:Record<string,any>;timeOnly?:boolean};
function text(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,size=F.small_size,color=theme.FOREGROUND,align:CanvasTextAlign='left'){
  ctx.font=`300 ${size}px "${theme.SANS_FONT}"`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y);
}
function line(ctx:CanvasRenderingContext2D,points:number[][],color:string,width=F.line_width,dash:number[]=[]){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
function dot(ctx:CanvasRenderingContext2D,x:number,y:number,color:string,r=F.marker_radius){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function frame(ctx:CanvasRenderingContext2D,b:Box){ctx.fillStyle=theme.PLOT.background;ctx.fillRect(b[0],b[1],b[2],b[3]);ctx.strokeStyle=theme.PLOT.stroke;ctx.lineWidth=theme.PLOT.width;ctx.strokeRect(b[0],b[1],b[2],b[3]);}
function smallFleet(ctx:CanvasRenderingContext2D,time:number){
  const box=F.spatial_frame,[left,top,w,h]=box;
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  const d=new WebsiteDrawing(ctx);d.width=w;d.height=h;d.frameOffset=[left,top];
  d.azimuth=F.spatial_azimuth;d.elevation=F.spatial_elevation;d.center=F.spatial_center as Vec;d.scale=F.spatial_scale;
  const lift=(p:Vec)=>raised(p,F.spatial_lift),span=F.grid_span;
  for(let a=-span;a<=span+.001;a+=F.grid_step){
    d.line([[a,-span,0],[a,span,0]],theme.GRID,F.grid_opacity,F.grid_width);
    d.line([[-span,a,0],[span,a,0]],theme.GRID,F.grid_opacity,F.grid_width);
  }
  d.line([[-span,-span,0],[span,-span,0],[span,span,0],[-span,span,0],[-span,-span,0]],theme.GRID,F.grid_opacity*2,F.grid_width);
  const points=spatial.robots.map(r=>position(r,time));
  spatial.robots.forEach((robot,i)=>{
    for(const [end,alpha,width] of [[spatial.duration,F.ghost_path_opacity,F.path_width],[time,1,F.path_width]] as number[][]){
      ctx.beginPath();bezierSegments(robot,end).forEach((piece,j)=>{const [a,b,c,e]=piece.map(p=>d.project(lift(p)));if(!j)ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);});
      ctx.strokeStyle=theme.ROBOT_COLORS[i];ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke();ctx.globalAlpha=1;
    }
    const start=d.project(lift(position(robot,0))),end=d.project(lift(position(robot,spatial.duration)));
    dot(ctx,start.x,start.y,theme.ROBOT_COLORS[i]);text(ctx,String(i+1),start.x+12,start.y-15,F.tick_size,theme.ROBOT_COLORS[i]);
    ctx.beginPath();ctx.arc(end.x,end.y,F.marker_radius+1,0,2*Math.PI);ctx.fillStyle=theme.BACKGROUND;ctx.fill();ctx.strokeStyle=theme.ROBOT_COLORS[i];ctx.lineWidth=1;ctx.stroke();
  });
  const contact=contacts.find(c=>Math.abs(c.time-time)<1e-6);
  if(contact){
    const [i,j]=contact.pair,a=lift(points[i]),b=lift(points[j]);
    d.line([a,b],F.contact_color,1,F.contact_width,F.contact_dash);
    for(const k of contact.pair){d.ring(lift(points[k]),spatial.separation/2,theme.ROBOT_COLORS[k],.35,'xy');d.ring(lift(points[k]),spatial.separation/2,theme.ROBOT_COLORS[k],.2,'xz');}
  }
  points.map((p,i)=>({p:lift(p),i})).sort((a,b)=>d.project(a.p).depth-d.project(b.p).depth).forEach(({p,i})=>{
    const a=position(spatial.robots[i],Math.max(0,time-.03)),b=position(spatial.robots[i],Math.min(spatial.duration,time+.03));
    d.drone(p,Math.atan2(b[1]-a[1],b[0]-a[0]),theme.ROBOT_COLORS[i],F.drone_size,time);
  });ctx.restore();
  ctx.strokeStyle=theme.SCENE_FRAME.stroke;ctx.globalAlpha=theme.SCENE_FRAME.opacity;ctx.lineWidth=theme.SCENE_FRAME.width;ctx.strokeRect(left,top,w,h);ctx.globalAlpha=1;
  text(ctx,'5 robots · 8 pairwise contacts',left+24,top+30,F.small_size,theme.MUTED);
  text(ctx,`t = ${time.toFixed(2)} s`,left+w-24,top+30,F.small_size,theme.MUTED,'right');
  distancePlot(ctx,time);
}
function distancePlot(ctx:CanvasRenderingContext2D,time:number){
  const [left,top,w,h]=F.spatial_plot,x=(t:number)=>left+w*t/spatial.duration,y=(v:number)=>top+h*(1-v/F.distance_max);
  frame(ctx,F.spatial_plot);ctx.fillStyle=theme.SCI_CHAPTER.shared_wash;ctx.fillRect(left,y(1),w,top+h-y(1));
  line(ctx,[[left,y(1)],[left+w,y(1)]],F.contact_color,1,F.contact_dash);
  line(ctx,spatialDistances.filter(p=>p[0]<=time).concat([[time,separation(time)/spatial.separation]]).map(([t,v])=>[x(t),y(v)]),theme.SAFE,1.8);
  for(const c of contacts)if(c.time<=time+1e-7)dot(ctx,x(c.time),y(1),F.contact_color);
  line(ctx,[[x(time),top],[x(time),top+h]],theme.MUTED,1);
  dot(ctx,x(time),y(separation(time)/spatial.separation),theme.SAFE);
  text(ctx,'Minimum separation / R',left,top-25,F.small_size);
  for(const v of [0,1,3])text(ctx,String(v),left-15,y(v),F.tick_size,theme.MUTED,'right');
  for(const t of [0,spatial.duration])text(ctx,t?'T':'0',x(t),top+h+23,F.tick_size,theme.MUTED,'center');
}
function largeFleet(ctx:CanvasRenderingContext2D,time:number,res:FinaleResources,f:FinaleFrame,opacity=1){
  const T=theme.TITLE_SLIDE,large=f.stage>=7;
  ctx.save();ctx.globalAlpha=opacity;
  if(large){
    const frame=res.largeFrame?.();
    if(frame)ctx.drawImage(frame,T.frame_left,T.frame_top,T.frame_width,T.frame_height);
  }else{
    const lc=res.layer.getContext('2d');drawHelix(lc,time,res.sprites,f.fleetHistory);
    ctx.drawImage(res.layer,0,0,theme.SLIDE.width,theme.SLIDE.height);
  }
  ctx.strokeStyle=theme.SCENE_FRAME.stroke;ctx.globalAlpha=opacity*theme.SCENE_FRAME.opacity;ctx.lineWidth=theme.SCENE_FRAME.width;ctx.strokeRect(T.frame_left,T.frame_top,T.frame_width,T.frame_height);ctx.globalAlpha=opacity;
  // Reuse the cover's camera, exact trails, drone sprites and physical-time loop.
  // Its API wall-time caption is retained; chart annotations use solver timing.
  const inset=theme.SCENE_FRAME.label_inset,size=theme.SCENE_FRAME.label_size;
  ctx.font=`400 ${size}px "${theme.MONO_FONT}"`;ctx.textBaseline='top';ctx.textAlign='left';
  ctx.shadowColor=theme.BACKGROUND;ctx.shadowBlur=6;
  ctx.fillStyle=theme.SAFE;ctx.fillText('✓ Collision-free',T.frame_left+inset,T.frame_top+inset);
  ctx.fillStyle=theme.MUTED;ctx.textBaseline='bottom';
  ctx.fillText(`${(large?largeFleetReplay.n:helix.n).toLocaleString('en-US')} robots`,T.frame_left+inset,T.frame_top+T.frame_height-inset);
  const seconds=large?largeFleetReplay.planning_seconds.toFixed(1):timing.wall_seconds.toFixed(2);
  ctx.textAlign='right';ctx.fillText(`Computed in ${seconds} s`,T.frame_left+T.frame_width-inset,T.frame_top+T.frame_height-inset);
  ctx.shadowBlur=0;
  drawHelixScaling(ctx,f.stage<6?0:f.stage===6?f.progress:1,f.stage<7?0:f.stage===7?f.progress:1,res.timeOnly,f.stage>=8?f.eased:0);
  ctx.restore();
}
export function drawFinale(ctx:CanvasRenderingContext2D,f:FinaleFrame,res:FinaleResources){
  ctx.clearRect(0,0,1600,900);ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,1600,900);
  if(f.kind==='evidence'){drawContactScaling(ctx,f,res.scalingLabels);return;}
  if(f.stage<4){smallFleet(ctx,physicalTime(f)!);return;}
  if(f.stage===4&&f.progress<1){
    smallFleet(ctx,spatial.duration);ctx.fillStyle=theme.BACKGROUND;ctx.globalAlpha=f.eased;ctx.fillRect(0,0,1600,900);ctx.globalAlpha=1;
    largeFleet(ctx,0,res,f,f.eased);return;
  }
  largeFleet(ctx,physicalTime(f)!,res,f);
}
