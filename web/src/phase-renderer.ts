/** Transparent overlay aligned to the actual typeset plot and legend bounds. */
import theme from '../generated/theme.json';
import layouts from '../../assets/phase-figures/layout.json';
import {controls,jet,partJet,rotate,support,locate,families,type Example,type Point} from './catalogue-model';
import {phaseState} from './phase-model';
import type {TheoryFrame} from './theory-playback';
const S=theme.PHASE_FIGURES;
type XY={x:number;y:number};

export function phaseProjection(panel=0){
  const L=layouts[panel===0?'slice-1p15':'slice-1p343'],P=S.sections[panel];
  const scale=Math.min(P.width/L.width,P.height/L.height);
  const x=P.left+(P.width-L.width*scale)/2,y=P.top+(P.height-L.height*scale)/2;
  const rect=(r:number[])=>({x:x+r[0]*scale,y:y+r[1]*scale,width:r[2]*scale,height:r[3]*scale});
  const plot=rect(L.plot),[xmin,xmax,ymin,ymax]=S.limits;
  const point=(p:Point):XY=>({x:plot.x+(p[0]-xmin)*plot.width/(xmax-xmin),y:plot.y+(ymax-p[1])*plot.height/(ymax-ymin)});
  return {plot,point};
}
export function phaseLegendLayout(ctx:CanvasRenderingContext2D){
  ctx.font=`300 ${S.legend_font_size}px "${theme.SANS_FONT}"`;
  return families.map((family,i)=>{
    const width=S.legend_swatch_size+S.legend_gap+ctx.measureText(family).width;
    return {family,x:S.legend_left+(i+.5)*S.legend_width/families.length-width/2,
      y:S.legend_top,width,height:S.legend_font_size,color:S.legend_colors[i],outline:S.legend_outline_colors[i]};
  });
}
function trace(ctx:CanvasRenderingContext2D,ex:Example,time:number,p:ReturnType<typeof phaseProjection>){
  // Contact arcs cover both adjoining cubic caps, avoiding a dark seam at exit.
  for(const kind of ['cubic','arc']){
    let start=0;
    for(const part of ex.parts){
      const end=Math.min(1,Math.max(0,(time-start)/part.duration));start+=part.duration;
      if(end<=0)break;
      if(part.kind!==kind)continue;
      ctx.beginPath();
      if(kind==='cubic'){
        const [a,b,c,d]=controls(ex,part,0,end).map(p.point);
        ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
      }else{
        const a=p.point(rotate(partJet(part,0),ex.rotation,ex.flip));
        const b=p.point(rotate(partJet(part,end),ex.rotation,ex.flip)),o=p.point([0,0]);
        const direction=(part.samples!.at(-1)![1]-part.samples![0][1])*ex.flip;
        ctx.arc(o.x,o.y,Math.hypot(a.x-o.x,a.y-o.y),Math.atan2(a.y-o.y,a.x-o.x),Math.atan2(b.y-o.y,b.x-o.x),direction>0);
      }
      ctx.strokeStyle=kind==='arc'?S.callout_color:S.trajectory_color;
      ctx.lineWidth=kind==='arc'?S.arc_width:S.trajectory_width;
      ctx.stroke();
    }
  }
}
function point(ctx:CanvasRenderingContext2D,p:XY,r:number,color:string){
  ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);
  ctx.fillStyle=color;ctx.fill();
}
export function drawPhaseOverlay(ctx:CanvasRenderingContext2D,f:TheoryFrame){
  ctx.clearRect(0,0,1600,900);
  const state=phaseState(f);if(state.snapshot>=2)return;
  ctx.save();
  for(const box of phaseLegendLayout(ctx)){
    const size=S.legend_swatch_size,cy=box.y+box.height/2;
    ctx.fillStyle=box.color;ctx.fillRect(box.x,cy-size/2,size,size);
    if(box.outline){
      ctx.strokeStyle=box.outline;ctx.lineWidth=S.legend_outline_width;
      ctx.strokeRect(box.x,cy-size/2,size,size);
    }
    ctx.fillStyle=S.trajectory_color;ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillText(box.family,box.x+size+S.legend_gap,cy);
    if(box.family===state.family){
      const pad=S.callout_padding;ctx.strokeStyle=S.callout_color;ctx.lineWidth=S.callout_width;
      ctx.strokeRect(box.x-pad,box.y-pad,box.width+2*pad,box.height+2*pad);
    }
  }
  for(const {example:ex,time} of state.examples){
    const p=phaseProjection(ex.panel),terminal=p.point(jet(ex,ex.duration));
    ctx.save();ctx.beginPath();ctx.rect(p.plot.x,p.plot.y,p.plot.width,p.plot.height);ctx.clip();
    // Keep the open terminal marker transparent to the phase map, with no line through it.
    ctx.save();ctx.beginPath();ctx.rect(p.plot.x,p.plot.y,p.plot.width,p.plot.height);
    ctx.moveTo(terminal.x+S.endpoint_radius,terminal.y);
    ctx.arc(terminal.x,terminal.y,S.endpoint_radius,0,2*Math.PI);ctx.clip('evenodd');
    ctx.lineCap='round';ctx.lineJoin='round';trace(ctx,ex,time,p);
    for(const t of support(ex).atoms)if(t<=time)point(ctx,p.point(jet(ex,t)),S.contact_radius,S.callout_color);
    if(time>0&&time<ex.duration)point(ctx,p.point(jet(ex,time)),S.cursor_radius,locate(ex,time).part.kind==='arc'?S.callout_color:S.trajectory_color);
    ctx.restore();
    ctx.beginPath();ctx.arc(terminal.x,terminal.y,S.endpoint_radius,0,2*Math.PI);
    ctx.strokeStyle=S.endpoint_color;ctx.lineWidth=S.endpoint_width;ctx.stroke();
    ctx.restore();
  }
  // Draw full initial disks above the plot frame, including their lower halves.
  for(const [panel,d0] of [1.15,1.343].entries())point(ctx,phaseProjection(panel).point([d0,0]),S.start_radius,S.endpoint_color);
  ctx.restore();
}
