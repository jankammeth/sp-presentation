/** Exact archived geometry with attached distance plots in columns or rows. */
import theme from '../generated/theme.json';
import {jet,controls,partJet,rotate,support,type Point} from './catalogue-model';
import {transitionPanels,transitionDistance} from './transition-model';
import type {TheoryFrame} from './theory-playback';
import type {Placement} from './theory-renderer';
const S=theme.CONTACT_TRANSITIONS;
type XY={x:number;y:number};
type Panel=ReturnType<typeof transitionPanels>[number];
export function transitionLayout(f:TheoryFrame,column:number){
  if(f.kind==='mergers'){
    const R=S.merger_rows,top=R.tops[column];
    const style={...S,...S.comparison,...S.framed_plot,
      box_top:top+R.plot_top,box_height:R.plot_height};
    return {left:R.scene_left,width:R.scene_width,radius:R.circle_radius,
      sceneTop:top+R.scene_top,sceneBottom:top+R.scene_bottom,
      originY:top+R.circle_origin_y,style,centerRadius:S.framed_plot.center_radius,
      horizontal:true,normFraction:R.norm_fractions[column],
      panel:{left:R.left,top,width:R.width,height:R.height},
      plot:[R.plot_left,style.box_top,R.plot_width,style.box_height]};
  }
  const layout=S.layouts.transitions;
  const scale=S.framed_plot.figure_scale;
  const base={...S,...S.comparison,...S.framed_plot};
  const width=layout.width*scale,left=layout.lefts[column]+(layout.width-width)/2;
  const style={...base,
    box_top:base.box_top+base.box_height*(1-scale)/2,box_height:base.box_height*scale,
  };
  // Slide 18 retains its established fixed spatial scale and column spacing.
  const sceneTop=S.framed_plot.scene_top,originY=S.framed_plot.circle_origin_y;
  const sceneBottom=S.framed_plot.scene_bottom;
  return {left,width,radius:S.framed_plot.circle_radius,
    sceneTop,sceneBottom,originY,style,centerRadius:S.framed_plot.center_radius,
    horizontal:false,normFraction:0.5,
    panel:{left:layout.lefts[column],top:S.panel.top,
      width:layout.width,height:S.panel.bottom-S.panel.top},
    plot:[left,style.box_top,width,style.box_height]};
}
function line(c:CanvasRenderingContext2D,a:XY,b:XY,color:string,width=1,alpha=1){
  c.save();c.globalAlpha*=alpha;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.restore();
}
function dot(c:CanvasRenderingContext2D,p:XY,r:number,color:string,open=false){
  c.beginPath();c.arc(p.x,p.y,r,0,2*Math.PI);c.fillStyle=open?theme.BACKGROUND:color;c.fill();c.strokeStyle=color;c.lineWidth=1.7;c.stroke();
}
type SpatialProjection={p:(r:Point)=>XY;radius:number};
export function transitionCallout(view:Panel,layout:ReturnType<typeof transitionLayout>){
  const C=layout.style,detail=C.details[view.id as keyof typeof C.details];
  const radius=layout.radius,originX=layout.left+layout.width/2,originY=layout.originY;
  const main:SpatialProjection={radius,p:(r:Point)=>{
    const q=rotate(r,view.angle);return {x:originX+radius*q[0],y:originY-radius*q[1]};
  }};
  const height=detail.width/C.focus_aspect;
  // The contact region leads to the attached norm-versus-time plot.
  const focus={left:originX+radius*(detail.center[0]-detail.width/2),
    top:originY-radius*(detail.center[1]+height/2),
    width:radius*detail.width,height:radius*height};
  // Fixed equal-axis framing includes the full disk on both slides.
  const area={left:layout.left,top:layout.sceneTop,width:layout.width,height:layout.sceneBottom-layout.sceneTop};
  const [left,top,width,boxHeight]=layout.plot;
  return {main,focus,area,box:{left,top,width,height:boxHeight}};
}
function spatialScene(c:CanvasRenderingContext2D,view:Panel,layout:ReturnType<typeof transitionLayout>,
    {p,radius}:SpatialProjection,area:{left:number;top:number;width:number;height:number}){
  const {left,top,width,height}=area;
  const style=layout.style;
  c.save();c.beginPath();c.rect(left,top,width,height);c.clip();
  const o=p([0,0]);c.beginPath();c.arc(o.x,o.y,radius,0,2*Math.PI);c.fillStyle=S.disk_color;c.fill();c.strokeStyle=S.grid_color;c.lineWidth=1;c.stroke();
  if(layout.centerRadius){
    c.beginPath();c.arc(o.x,o.y,layout.centerRadius,0,2*Math.PI);c.fillStyle=S.grid_color;c.fill();
  }
  const ex=view.state.example;
  // Endpoint loci have no flight cursor; each point is evaluated from saved data.
  for(const end of [false,true]){
    c.save();
    c.beginPath();view.sequence.forEach(({example},i)=>{const q=p(jet(example,end?1:0));if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});
    c.setLineDash(style.locus_dash);
    c.globalAlpha=1;c.strokeStyle=style.locus_color;c.lineWidth=style.locus_width;
    c.stroke();c.restore();
  }
  function paths(color:string,onlyCubic=false){
    for(const kind of ['cubic','arc'])for(const part of ex.parts){
      if(part.kind!==kind||onlyCubic&&kind!=='cubic')continue;
      c.beginPath();c.lineWidth=kind==='arc'?S.arc_width:style.path_width;c.strokeStyle=kind==='arc'?S.contact_color:color;
      if(kind==='cubic'){
        const [a,b,d,e]=controls(ex,part).map(p);c.moveTo(a.x,a.y);c.bezierCurveTo(b.x,b.y,d.x,d.y,e.x,e.y);
      }else{
        const a=p(rotate(partJet(part,0),ex.rotation,ex.flip)),b=p(rotate(partJet(part,1),ex.rotation,ex.flip));
        const direction=(part.samples!.at(-1)![1]-part.samples![0][1])*ex.flip;
        c.arc(o.x,o.y,radius,Math.atan2(a.y-o.y,a.x-o.x),Math.atan2(b.y-o.y,b.x-o.x),direction>0);
      }
      c.stroke();
    }
  }
  c.lineCap='round';c.lineJoin='round';
  // Keep every trajectory stroke opaque, independently of guide or fill opacity.
  c.globalAlpha=1;
  paths(style.path_color);
  if(!view.state.feasible){c.save();c.beginPath();c.arc(o.x,o.y,radius,0,2*Math.PI);c.clip();paths(S.failure_color,true);c.restore();}
  const active=support(ex);
  for(const t of active.atoms)dot(c,p(jet(ex,t)),S.contact_radius,S.contact_color);
  dot(c,p(jet(ex,0)),S.endpoint_radius,style.path_color);
  dot(c,p(jet(ex,1)),S.endpoint_radius,style.path_color,true);
  c.restore();
}
function geometry(c:CanvasRenderingContext2D,view:Panel,layout:ReturnType<typeof transitionLayout>){
  const C=S.comparison,{main,focus,box,area}=transitionCallout(view,layout);
  spatialScene(c,view,layout,main,area);
  const color=C.connector_color;
  if(layout.horizontal){
    line(c,{x:focus.left+focus.width,y:focus.top},{x:box.left,y:box.top},color,C.connector_width);
    line(c,{x:focus.left+focus.width,y:focus.top+focus.height},{x:box.left,y:box.top+box.height},color,C.connector_width);
  }else{
    line(c,{x:focus.left,y:focus.top+focus.height},{x:box.left,y:box.top},color,C.connector_width);
    line(c,{x:focus.left+focus.width,y:focus.top+focus.height},{x:box.left+box.width,y:box.top},color,C.connector_width);
  }
  c.strokeStyle=color;c.lineWidth=C.focus_border_width;c.strokeRect(focus.left,focus.top,focus.width,focus.height);
}

function plot(c:CanvasRenderingContext2D,v:Panel,layout:ReturnType<typeof transitionLayout>){
  const [left,top,width,height]=layout.plot;
  const style=layout.style;
  const C=layout.style;
  c.fillStyle=C.box_fill;c.fillRect(left,top,width,height);
  const x=(t:number)=>left+width*(t-v.from)/(v.to-v.from);
  // Values remain distances throughout; the viewport is centered on R=1.
  const y=(distance:number)=>top+height*(v.hi-(distance-1))/(v.hi-v.lo),threshold=y(1);
  c.save();c.beginPath();c.rect(left,top,width,height);c.clip();
  c.save();c.fillStyle=S.failure_color;c.globalAlpha*=S.failure_fill;c.fillRect(left,threshold,width,top+height-threshold);c.restore();
  line(c,{x:left,y:threshold},{x:left+width,y:threshold},S.grid_color,1.2);
  const ex=v.state.example;
  const count=S.plot_samples,points=Array.from({length:count+1},(_,i)=>{
    const t=v.from+(v.to-v.from)*i/count,distance=transitionDistance(ex,t);
    return {x:x(t),y:y(distance),distance};
  });
  // Stroke each continuous curve once. Separate subpixel strokes leave pale seams.
  c.globalAlpha=1;
  c.lineCap='round';c.lineJoin='round';c.lineWidth=style.path_width;
  c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.strokeStyle=style.path_color;c.stroke();
  c.beginPath();let continuing=false;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],violates=Math.min(a.distance,b.distance)<1-S.violation_epsilon;
    if(violates){if(!continuing)c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);}
    continuing=violates;
  }
  c.strokeStyle=S.failure_color;c.stroke();
  const active=support(ex);
  for(const [a,b] of active.arcs)line(c,{x:x(a),y:threshold},{x:x(b),y:threshold},S.contact_color,S.arc_width);
  for(const t of active.atoms)dot(c,{x:x(t),y:y(transitionDistance(ex,t))},S.contact_radius,S.contact_color);
  c.restore();
  c.strokeStyle=S.grid_color;c.lineWidth=S.framed_plot.frame_width;
  c.strokeRect(left,top,width,height);
}
export function drawTransition(c:CanvasRenderingContext2D,f:TheoryFrame){
  for(const v of transitionPanels(f)){
    if(v.opacity===0)continue;
    c.save();c.globalAlpha*=v.opacity;
    const layout=transitionLayout(f,v.column);
    {
      const P=layout.panel,F=theme.SCENE_FRAME;
      c.save();c.globalAlpha*=F.opacity;c.strokeStyle=F.stroke;c.lineWidth=F.width;
      c.strokeRect(P.left,P.top,P.width,P.height);c.restore();
    }
    geometry(c,v,layout);plot(c,v,layout);c.restore();
  }
}
export function transitionAnnotations(f:TheoryFrame):Record<string,Placement>{
  const labels:Record<string,Placement>={};
  for(const v of transitionPanels(f)){
    const at=(x:number,y:number,align:Placement['align']='left'):Placement=>({x,y,align,opacity:v.opacity});
    const layout=transitionLayout(f,v.column),[left,top,width,height]=layout.plot;
    const F=theme.SCENE_FRAME,panel=layout.panel,headerY=panel.top+F.label_inset+F.label_size*0.65;
    labels[`${v.id}Mode`]=at(panel.left+F.label_inset,headerY);
    labels[`${v.id}Transition`]=at(panel.left+panel.width-F.label_inset,headerY,'right');
    const P=S.framed_plot;
    labels[`${v.id}Distance`]=at(left+width*layout.normFraction,top+P.norm_top,'center');
    labels[`${v.id}Radius`]=at(left+P.label_inset,top+height*v.hi/(v.hi-v.lo)+P.radius_below);
    labels[`${v.id}Time`]=at(left+width-P.label_inset,top+height-P.label_inset,'right');
  }
  return labels;
}
