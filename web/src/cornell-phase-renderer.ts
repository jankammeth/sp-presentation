/** The original slice polygons in the deck's warm, quiet plot style. */
import theme from '../generated/theme.json';
import geometry from '../../assets/cornell-phase/geometry.json';
import {controls,jet,partJet,rotate,support,type Example,type Point} from './catalogue-model';
import {cornellPhaseState,phaseTour} from './cornell-phase-model';
const S=theme.CORNELL_PHASE;
type XY={x:number;y:number};
export function cornellPhaseProjection(){
  const [xmin,xmax,ymin,ymax]=S.limits,scale=S.width/(xmax-xmin);
  const height=(ymax-ymin)*scale;
  return {x:S.left,y:S.top,width:S.width,height,scale,
    point:([x,y]:Point):XY=>({x:S.left+(x-xmin)*scale,y:S.top+(ymax-y)*scale})};
}
export function cornellFamilyPosition(index:number){
  return {x:S.legend_left,y:S.legend_top+index*S.legend_step};
}
export function cornellPhaseLegendLayout(){
  const p=cornellPhaseProjection(),x=p.x+S.key_inset_x,y=p.y+p.height-S.key_inset_bottom-S.key_row_gap;
  return {x,y,box:{x:x-S.key_padding,y:y-S.key_font_size/2-S.key_padding,
    width:S.key_width,height:S.key_row_gap+S.key_font_size+2*S.key_padding}};
}
export function cornellPhaseAnnotations(ex:Example){
  const p=cornellPhaseProjection(),start=p.point([ex.d0,0]),end=p.point(ex.endpoint as Point);
  const key=cornellPhaseLegendLayout(),keyX=key.x+S.key_line_length+S.key_label_gap;
  return {initial:{x:start.x,y:start.y+33,align:'center',size:S.math_size},
    endpoint:{x:end.x-18,y:end.y-25,align:'right',size:S.math_size},
    horizontal:{x:p.x+p.width/2,y:p.y+p.height+52,align:'center',size:S.math_size},
    vertical:{x:p.x-76,y:p.y+p.height/2,align:'center',size:S.math_size},
    legendContact:{x:keyX,y:key.y,align:'left',size:S.key_font_size},
    legendDistance:{x:keyX,y:key.y+S.key_row_gap,align:'left',size:S.key_font_size}};
}
function dot(ctx:CanvasRenderingContext2D,p:XY,r:number,color:string){
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
}
function extendRegionFrame(region:{family:string;points:number[][]}){
  if(region.family!=='P')return region;
  // The P region continues to the left of its complete saved boundary. Only
  // move the two artificial frame corners; preserve every numerical vertex.
  const left=Math.min(...region.points.map(p=>p[0]));
  return {...region,points:region.points.map(([x,y])=>
    x===left&&(y===0||y===S.limits[3])?[Math.min(x,S.limits[0]),y]:[x,y])};
}
function regionOutline(ctx:CanvasRenderingContext2D,points:number[][],project:(p:Point)=>XY){
  const [xmin,xmax,ymin,ymax]=S.limits,near=(a:number,b:number)=>Math.abs(a-b)<1e-7;
  ctx.beginPath();
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    // Emphasize the selected region, while keeping the plot frame neutral.
    if([xmin,xmax].some(x=>near(a[0],x)&&near(b[0],x))||[ymin,0,ymax].some(y=>near(a[1],y)&&near(b[1],y)))continue;
    const A=project(a as Point),B=project(b as Point);ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);
  }
  ctx.strokeStyle=S.active_color;ctx.lineWidth=S.active_boundary_width;ctx.stroke();
}
export function drawCornellPhase(ctx:CanvasRenderingContext2D,seconds:number,drawCallout=true){
  const {example:ex,boundarySlice,changingSlice}=cornellPhaseState(seconds),p=cornellPhaseProjection();
  const slice=geometry.slices[ex.d0<1.25?0:1];
  ctx.clearRect(0,0,1600,900);ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  ctx.save();ctx.beginPath();ctx.rect(p.x,p.y,p.width,p.height);ctx.clip();
  ctx.fillStyle=S.background;ctx.fillRect(p.x,p.y,p.width,p.height);
  function poly(points:number[][],sign=1){
    ctx.beginPath();points.forEach((v,i)=>{const q=p.point([v[0],sign*v[1]]);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});
  }
  const regions=changingSlice?[{family:'PP',points:boundarySlice.pp_polygon}]:slice.polygons.map(extendRegionFrame);
  // Reflect only the phase geometry. The saved trajectory is drawn once below.
  for(const sign of [1,-1]){
    for(const region of regions){
      if(region.family!==ex.label)continue;
      poly(region.points,sign);ctx.closePath();ctx.fillStyle=S.active_fill;ctx.fill();
    }
    for(const boundary of boundarySlice.boundaries){
      poly(boundary.points,sign);ctx.strokeStyle=S.boundary_color;
      ctx.globalAlpha=S.boundary_alpha;ctx.lineWidth=S.boundary_width;ctx.stroke();
    }
  }
  ctx.globalAlpha=1;
  const origin=p.point([0,0]);
  ctx.beginPath();ctx.moveTo(p.x,origin.y);ctx.lineTo(p.x+p.width,origin.y);
  ctx.strokeStyle=S.zero_axis_color;ctx.lineWidth=S.zero_axis_width;ctx.stroke();
  ctx.beginPath();ctx.arc(origin.x,origin.y,p.scale,0,2*Math.PI);ctx.closePath();
  ctx.fillStyle=S.collision_fill;ctx.fill();ctx.strokeStyle=S.frame_color;ctx.lineWidth=S.frame_width;ctx.stroke();
  for(const sign of [1,-1])for(const region of regions)if(region.family===ex.label){
    regionOutline(ctx,region.points,([x,y])=>p.point([x,sign*y]));
  }
  // Every frame draws the entire saved path, never a progressively revealed tip.
  for(const kind of ['cubic','arc'])for(const part of ex.parts){
    if(part.kind!==kind)continue;ctx.beginPath();
    if(kind==='cubic'){
      const [a,b,c,d]=controls(ex,part).map(p.point);ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
    }else{
      const a=p.point(rotate(partJet(part,0),ex.rotation,ex.flip)),b=p.point(rotate(partJet(part,1),ex.rotation,ex.flip));
      const positive=(part.samples!.at(-1)![1]-part.samples![0][1])*ex.flip>0;
      ctx.arc(origin.x,origin.y,p.scale,Math.atan2(a.y-origin.y,a.x-origin.x),Math.atan2(b.y-origin.y,b.x-origin.x),positive);
    }
    if(kind==='arc'){
      ctx.strokeStyle=S.contact_outline_color;ctx.lineWidth=S.contact_width+2*S.contact_outline_width;ctx.stroke();
    }
    ctx.strokeStyle=kind==='arc'?S.contact_color:S.trajectory_color;
    ctx.lineWidth=kind==='arc'?S.contact_width:S.trajectory_width;ctx.stroke();
  }
  for(const t of support(ex).atoms){
    dot(ctx,p.point(jet(ex,t)),S.contact_radius,S.contact_color);
    ctx.strokeStyle=S.contact_outline_color;ctx.lineWidth=S.contact_outline_width;ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle=S.frame_color;ctx.lineWidth=S.frame_width;ctx.strokeRect(p.x,p.y,p.width,p.height);
  ctx.font=`300 ${S.tick_font_size}px "${theme.SANS_FONT}"`;ctx.fillStyle=theme.MUTED;ctx.textAlign='center';ctx.textBaseline='top';
  for(const x of S.x_ticks){
    const q=p.point([x,S.limits[2]]);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x,q.y-S.tick_length);ctx.stroke();ctx.fillText(String(x).replace('-','−'),q.x,q.y+12);
  }
  ctx.textAlign='right';ctx.textBaseline='middle';
  for(const y of [-1.5,-1,-.5,0,.5,1,1.5]){
    const q=p.point([S.limits[0],y]);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x+S.tick_length,q.y);ctx.stroke();ctx.fillText(String(y).replace('-','−'),q.x-14,q.y);
  }
  dot(ctx,p.point([ex.d0,0]),S.start_radius,S.trajectory_color);
  const end=p.point(ex.endpoint as Point);
  // Opaque white center masks the region fill and trajectory beneath the endpoint.
  dot(ctx,end,S.endpoint_radius,S.background);ctx.strokeStyle=S.trajectory_color;ctx.lineWidth=S.endpoint_width;ctx.stroke();
  // An attached detail of the same slice: keep the complete trajectory visible.
  // The inset sits in the disk's lower half, away from the upper trajectory.
  if(ex.d0>1.34299){
    const [xmin,xmax,ymin,ymax]=S.detail_limits,[exx,exy]=ex.endpoint;
    const inside=Math.min(exx-xmin,xmax-exx,exy-ymin,ymax-exy);
    const alpha=Math.max(0,Math.min(1,inside/.012));
    if(alpha>0){
      const scale=S.detail_width/(xmax-xmin),height=(ymax-ymin)*scale;
      const detail=([x,y]:number[])=>({x:S.detail_left+(x-xmin)*scale,y:S.detail_top+(ymax-y)*scale});
      ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=S.frame_color;ctx.lineWidth=S.frame_width;
      const a=p.point([xmin,ymax]),b=p.point([xmax,ymin]);
      ctx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
      ctx.beginPath();ctx.moveTo(b.x,a.y);ctx.lineTo(S.detail_left,S.detail_top);ctx.stroke();
      ctx.fillStyle=S.background;ctx.fillRect(S.detail_left,S.detail_top,S.detail_width,height);
      ctx.save();ctx.beginPath();ctx.rect(S.detail_left,S.detail_top,S.detail_width,height);ctx.clip();
      const path=(points:number[][])=>{ctx.beginPath();points.forEach((v,i)=>{const q=detail(v);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});};
      for(const region of slice.polygons)if(region.family===ex.label){path(region.points);ctx.closePath();ctx.fillStyle=S.active_fill;ctx.fill();}
      for(const boundary of slice.boundaries){path(boundary.points);ctx.strokeStyle=S.boundary_color;ctx.lineWidth=S.boundary_width;ctx.stroke();}
      for(const region of slice.polygons)if(region.family===ex.label)regionOutline(ctx,region.points,detail);
      dot(ctx,detail(ex.endpoint),S.endpoint_radius,S.background);ctx.strokeStyle=S.trajectory_color;ctx.lineWidth=S.endpoint_width;ctx.stroke();
      ctx.restore();ctx.strokeStyle=S.frame_color;ctx.lineWidth=S.frame_width;ctx.strokeRect(S.detail_left,S.detail_top,S.detail_width,height);
      ctx.restore();
    }
  }
  ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=theme.MUTED;
  ctx.font=`400 ${S.legend_heading_size}px "${theme.MONO_FONT}"`;
  const headingY=p.y+S.heading_inset_y;
  ctx.fillText('Endpoint space',p.x+S.heading_inset_x,headingY);
  ctx.fillText('Contact families',S.legend_left,headingY);
  ctx.font=`300 ${S.legend_font_size}px "${theme.SANS_FONT}"`;
  phaseTour.families.forEach((family,i)=>{
    const {x,y}=cornellFamilyPosition(i),active=ex.label===family;
    // Browser playback slides a separate rectangle beneath this transparent
    // canvas. Static review frames draw its settled position here instead.
    if(active&&drawCallout){
      ctx.fillStyle=S.active_fill;
      ctx.fillRect(x-S.legend_callout_padding,y-S.legend_callout_height/2,S.legend_callout_width,S.legend_callout_height);
    }
    ctx.fillStyle=active?S.legend_active_text:S.trajectory_color;ctx.fillText(family,x,y);
  });
  // Draw the lower-left legend directly over the phase regions, with no box.
  const key=cornellPhaseLegendLayout();
  dot(ctx,{x:key.x+S.key_line_length/2,y:key.y},S.contact_radius,S.contact_color);
  ctx.strokeStyle=S.contact_outline_color;ctx.lineWidth=S.contact_outline_width;ctx.stroke();
  ctx.beginPath();ctx.moveTo(key.x,key.y+S.key_row_gap);ctx.lineTo(key.x+S.key_line_length,key.y+S.key_row_gap);
  ctx.strokeStyle=S.trajectory_color;ctx.lineWidth=S.trajectory_width;ctx.stroke();
  ctx.restore();
}
