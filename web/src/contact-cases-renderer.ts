/** Held robot poses and their complete distance traces, using one physical time. */
import theme from '../generated/theme.json';
import {WebsiteDrawing,type Vec} from '../vendor/website-drawing';
import {contactCases,robotJet,robotControls,caseDistance,type ContactCase} from './contact-cases-model';
import {contactCaseNames} from './contact-cases-content.mjs';
const C=theme.CONTACT_CASES;
function dot(ctx:CanvasRenderingContext2D,x:number,y:number,r=C.contact_radius){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=C.heading_color;ctx.fill();
}
function scene(ctx:CanvasRenderingContext2D,row:ContactCase,i:number){
  const left=C.scene_left,top=C.row_tops[i]+C.scene_offset;
  ctx.save();ctx.beginPath();ctx.rect(left,top,C.scene_width,C.scene_height);ctx.clip();
  // Original website projection and geometry, scaled uniformly for a half-slide row.
  const d=new WebsiteDrawing(ctx);d.width=C.scene_width;d.height=C.scene_height;
  d.frameOffset=[left,top];d.azimuth=C.azimuth;d.elevation=C.elevation;
  d.center=[0,0,C.lift];d.scale=C.scene_scale;
  const lift=(p:number[]):Vec=>[p[0],p[1],C.lift];
  for(let x=-C.grid_span;x<=C.grid_span;x+=C.grid_step){
    d.line([[x,-C.grid_span,0],[x,C.grid_span,0]],theme.GRID,C.grid_opacity,.7);
    d.line([[-C.grid_span,x,0],[C.grid_span,x,0]],theme.GRID,C.grid_opacity,.7);
  }
  for(let robot=0;robot<2;robot++){
    let start=0;
    for(const part of row.example.parts){
      ctx.beginPath();
      if(part.kind==='cubic'){
        const [a,b,c,e]=robotControls(row,part,robot).map(p=>d.project(lift(p)));
        ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
      }else{
        // Saved angular states evaluate the circular path, never a cubic stand-in.
        for(let j=0;j<=160;j++){
          const p=d.project(lift(robotJet(row,start+part.duration*j/160,robot)));
          if(j===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
        }
      }
      ctx.globalAlpha=part.kind==='arc'?1:C.path_opacity;
      ctx.strokeStyle=part.kind==='arc'?C.heading_color:theme.ROBOT_COLORS[robot];
      ctx.lineWidth=part.kind==='arc'?C.active_width:C.path_width;ctx.stroke();ctx.globalAlpha=1;
      start+=part.duration;
    }
    for(const time of row.active.atoms){const p=d.project(lift(robotJet(row,time,robot)));dot(ctx,p.x,p.y,3);}
    const p=lift(robotJet(row,row.time,robot));
    d.ring(p,.5,theme.ROBOT_COLORS[robot],C.envelope_opacity);
    d.ring(p,.5,theme.ROBOT_COLORS[robot],C.envelope_opacity*.6,'xz',false);
    d.ring(p,.5,theme.ROBOT_COLORS[robot],C.envelope_opacity*.4,'yz',false);
  }
  const points=[0,1].map(robot=>lift(robotJet(row,row.time,robot)));
  d.line(points,C.curve_color,1,1.5,[5,5]);
  [0,1].sort((a,b)=>d.project(points[a]).depth-d.project(points[b]).depth).forEach(robot=>{
    const v=robotJet(row,row.time,robot,1);
    d.drone(points[robot],Math.atan2(v[1],v[0]),theme.ROBOT_COLORS[robot],C.drone_size,row.time);
  });
  ctx.restore();ctx.save();ctx.strokeStyle=theme.SCENE_FRAME.stroke;
  ctx.globalAlpha=theme.SCENE_FRAME.opacity;ctx.lineWidth=theme.SCENE_FRAME.width;
  ctx.strokeRect(left,top,C.scene_width,C.scene_height);ctx.restore();
}
export function casePlotPoint(i:number,time:number,distance=caseDistance(contactCases[i],time)){
  const [low,high]=C.distance_ranges[i];
  return {x:C.plot_left+time/contactCases[i].example.duration*C.plot_width,
    y:C.row_tops[i]+C.plot_offset+(high-distance)/(high-low)*C.plot_height};
}
function distancePlot(ctx:CanvasRenderingContext2D,row:ContactCase,i:number){
  const top=C.row_tops[i]+C.plot_offset,bottom=top+C.plot_height,left=C.plot_left,right=left+C.plot_width;
  const threshold=casePlotPoint(i,0,1).y;
  ctx.save();ctx.fillStyle=theme.PLOT.background;ctx.fillRect(left,top,C.plot_width,C.plot_height);
  ctx.fillStyle=theme.CONTACT_REPLAY.exclusion_fill;ctx.globalAlpha=theme.CONTACT_REPLAY.exclusion_opacity;
  ctx.fillRect(left,threshold,C.plot_width,bottom-threshold);ctx.globalAlpha=1;
  ctx.strokeStyle=theme.CONTACT_REPLAY.guide_color;ctx.lineWidth=1;ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(left,threshold);ctx.lineTo(right,threshold);ctx.stroke();ctx.setLineDash([]);
  ctx.save();ctx.beginPath();ctx.rect(left,top,C.plot_width,C.plot_height);ctx.clip();
  // Include every exact contact/junction time in the trace, even between samples.
  const times=[...Array.from({length:C.plot_samples+1},(_,k)=>row.example.duration*k/C.plot_samples),...row.active.atoms,...row.active.arcs.flat()].sort((a,b)=>a-b);
  ctx.beginPath();times.forEach((t,k)=>{const p=casePlotPoint(i,t);if(k===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);});
  ctx.lineWidth=C.curve_width;ctx.strokeStyle=C.curve_color;ctx.stroke();
  ctx.strokeStyle=C.heading_color;ctx.lineWidth=C.active_width;
  for(const [a,b] of row.active.arcs){ctx.beginPath();ctx.moveTo(casePlotPoint(i,a).x,threshold);ctx.lineTo(casePlotPoint(i,b).x,threshold);ctx.stroke();}
  ctx.restore();
  for(const t of row.active.atoms)dot(ctx,casePlotPoint(i,t).x,threshold);
  const boundaries=row.active.arcs.flat();
  ctx.strokeStyle=C.heading_color;ctx.lineWidth=1;ctx.setLineDash([3,5]);
  for(const t of [...row.active.atoms,...boundaries]){const x=casePlotPoint(i,t).x;ctx.beginPath();ctx.moveTo(x,threshold+6);ctx.lineTo(x,bottom);ctx.stroke();}
  // Only the isolated contact uses a cursor; the boundary arc marks its full interval.
  if(row.active.atoms.length){
    const point=casePlotPoint(i,row.time);
    ctx.strokeStyle=theme.MUTED;ctx.globalAlpha=.55;ctx.beginPath();ctx.moveTo(point.x,top);ctx.lineTo(point.x,point.y-8);ctx.stroke();ctx.globalAlpha=1;
  }
  ctx.setLineDash([]);
  ctx.strokeStyle=theme.PLOT.stroke;ctx.lineWidth=theme.PLOT.width;ctx.strokeRect(left,top,C.plot_width,C.plot_height);
  ctx.beginPath();for(const value of [1,C.distance_ticks[i]]){const y=casePlotPoint(i,0,value).y;ctx.moveTo(left,y);ctx.lineTo(left+6,y);ctx.moveTo(right,y);ctx.lineTo(right-6,y);}ctx.stroke();
  ctx.restore();
}
export function drawContactCases(ctx:CanvasRenderingContext2D,showBoundary=true){
  ctx.clearRect(0,0,1600,900);ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,1600,900);
  for(const [i,row] of contactCases.entries()){
    if(i===1&&!showBoundary)continue;
    scene(ctx,row,i);distancePlot(ctx,row,i);
    ctx.font=`300 ${C.heading_size}px "${theme.SANS_FONT}"`;ctx.fillStyle=C.heading_color;ctx.textBaseline='middle';ctx.textAlign='left';
    ctx.fillText(contactCaseNames[i],C.scene_left,C.row_tops[i]);
  }
}
