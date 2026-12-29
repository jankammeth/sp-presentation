/** Scientific diagrams built from the same archived model as the live clock. */
import theme from '../generated/theme.json';
import {mix} from './model';
import {examples,families,contactBounds,jet,partJet,controls,support,invariants,curvature,rotate,type Point,type Example} from './catalogue-model';
import {drawTransition,transitionAnnotations} from './transition-renderer';
import type {TheoryFrame} from './theory-playback';
import type {Placement} from './theory-renderer';
const S=theme.CONTACT_CATALOGUE,V=theme.RELATIVE_VIEW;
type XY={x:number;y:number};
type Project=(p:Point)=>XY;
export const catalogueKinds=['invariants','transitions','mergers','catalogue','proof','regimes'];
const overviewGeometry=families.map(label=>{
  const ex=examples[label],angle=Math.PI-Math.atan2(ex.endpoint[1],ex.endpoint[0]-ex.d0);
  return {angle,...contactBounds(ex,angle)};
});
function line(ctx:CanvasRenderingContext2D,a:XY,b:XY,color:string,alpha=1,width=1,dash:number[]=[]){ctx.save();ctx.globalAlpha*=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();}
function dot(ctx:CanvasRenderingContext2D,p:XY,color:string,r=S.dot_radius,open=false){ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);ctx.fillStyle=open?theme.BACKGROUND:color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();}
function text(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,size=S.caption_size,color=theme.FOREGROUND,align:CanvasTextAlign='left',mono=false){ctx.save();ctx.font=`${mono?'400':'300'} ${size}px "${mono?theme.MONO_FONT:theme.SANS_FONT}"`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(value,x,y);ctx.restore();}
function project(cx=S.origin_x,cy=S.origin_y,radius=S.radius,angle=0):Project{return p=>{const q=rotate(p,angle);return {x:cx+radius*q[0],y:cy-radius*q[1]};};}
function disk(ctx:CanvasRenderingContext2D,p:Project,radius:number){const o=p([0,0]);ctx.save();ctx.beginPath();ctx.arc(o.x,o.y,radius,0,2*Math.PI);ctx.fillStyle=S.disk_color;ctx.save();ctx.globalAlpha*=S.disk_opacity;ctx.fill();ctx.restore();ctx.strokeStyle=S.grid_color;ctx.lineWidth=.8;ctx.stroke();dot(ctx,o,S.muted_color,2);ctx.restore();}
function frame(ctx:CanvasRenderingContext2D){ctx.save();ctx.strokeStyle=theme.SCENE_FRAME.stroke;ctx.globalAlpha=theme.SCENE_FRAME.opacity;ctx.lineWidth=theme.SCENE_FRAME.width;ctx.strokeRect(V.frame_left,V.frame_top,V.frame_width,V.frame_height);ctx.restore();}
function trace(ctx:CanvasRenderingContext2D,ex:Example,p:Project,until=ex.duration,opacity=1){
  ctx.save();ctx.globalAlpha*=opacity;
  // Paint arcs last, with flush ends, so the outgoing cubic's cap cannot tint an arc endpoint.
  for(const kind of ['cubic','arc']){let start=0;
  for(const part of ex.parts){
    const end=Math.min(1,(until-start)/part.duration);if(end<=0)break;
    start+=part.duration;if(part.kind!==kind)continue;
    ctx.lineCap=kind==='arc'?'butt':'round';
    ctx.beginPath();ctx.strokeStyle=part.kind==='arc'?S.reaction_color:S.near_color;ctx.lineWidth=part.kind==='arc'?S.arc_width:S.line_width;
    if(part.kind==='cubic'){
      const [a,b,c,d]=controls(ex,part,0,end).map(p);ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
    }else{
      // A boundary arc has exact circular spatial geometry. Its traversal uses the saved clock.
      const samples=part.samples!,a=rotate(partJet(part,0),ex.rotation,ex.flip),b=rotate(partJet(part,end),ex.rotation,ex.flip),o=p([0,0]),pa=p(a),pb=p(b),radius=Math.hypot(pa.x-o.x,pa.y-o.y);
      const direction=(samples.at(-1)![1]-samples[0][1])*ex.flip;
      ctx.arc(o.x,o.y,radius,Math.atan2(pa.y-o.y,pa.x-o.x),Math.atan2(pb.y-o.y,pb.x-o.x),direction>0);
    }
    ctx.stroke();
  }}
  ctx.restore();
}
function diagram(ctx:CanvasRenderingContext2D,ex:Example,p:Project,radius:number,time?:number,contactAlpha=1,arcEndpointMarkers=true,contactRadius=5){
  disk(ctx,p,radius);trace(ctx,ex,p,ex.duration,time===undefined?1:S.ghost_opacity);
  if(time!==undefined)trace(ctx,ex,p,time);
  dot(ctx,p(jet(ex,0)),S.near_color,4);dot(ctx,p(jet(ex,ex.duration)),S.near_color,4,true);
  ctx.save();ctx.globalAlpha*=contactAlpha;
  const {atoms,arcs}=support(ex);
  for(const t of atoms)dot(ctx,p(jet(ex,t)),S.reaction_color,contactRadius);
  if(arcEndpointMarkers)for(const interval of arcs)for(const t of interval)dot(ctx,p(jet(ex,t)),S.reaction_color,3);
  ctx.restore();
  if(time!==undefined)dot(ctx,p(jet(ex,time)),S.near_color,5);
}
function timeline(ctx:CanvasRenderingContext2D,ex:Example,x:number,y:number,width=S.timeline_width,time?:number){
  line(ctx,{x,y},{x:x+width,y},S.grid_color,.55);const scale=width/ex.duration;
  const {atoms,arcs}=support(ex);
  for(const [a,b] of arcs)line(ctx,{x:x+a*scale,y},{x:x+b*scale,y},S.reaction_color,1,5);
  for(const t of atoms)dot(ctx,{x:x+t*scale,y},S.reaction_color,4);
  text(ctx,'0',x,y+23,18,S.muted_color,'center');text(ctx,'T',x+width,y+23,18,S.muted_color,'center');
  if(time!==undefined)line(ctx,{x:x+time*scale,y:y-10},{x:x+time*scale,y:y+10},S.near_color,1,1.3);
}
export function invariantState(f:TheoryFrame){
  const ex=f.stage===5?examples.AP:examples.P;
  const tc=support(ex).atoms[0]??ex.duration/2;
  const time=f.stage===2?f.progress*tc:f.stage===3?tc+(ex.duration-tc)*f.progress:f.stage>=4?f.progress*ex.duration:0;
  const rotation=f.stage===1?.48*f.eased:.48;
  return {ex,time,rotation:f.stage===5?0:rotation};
}
function invariantPlot(ctx:CanvasRenderingContext2D,ex:Example,time:number,field:'gamma'|'energy',top:number,color:string){
  const left=S.panel_left,width=S.panel_width-35,height=S.plot_height,base=invariants(ex,0)[field];
  const x=(t:number)=>left+width*t/ex.duration,y=(value:number)=>top+height*(1.5-value/base)/2;
  line(ctx,{x:left,y:top+height},{x:left+width,y:top+height},S.grid_color,.5);
  const {atoms,arcs}=support(ex);
  ctx.save();ctx.fillStyle=S.reaction_color;ctx.globalAlpha=.06;
  for(const [a,b] of arcs)ctx.fillRect(x(a),top,x(b)-x(a),height);ctx.restore();
  for(const t of atoms)line(ctx,{x:x(t),y:top},{x:x(t),y:top+height},S.reaction_color,.35,1,[4,5]);
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2.2;ctx.beginPath();
  for(let i=0;i<=160;i++){const t=ex.duration*i/160,point={x:x(t),y:y(invariants(ex,t)[field])};if(i)ctx.lineTo(point.x,point.y);else ctx.moveTo(point.x,point.y);}ctx.stroke();ctx.restore();
  line(ctx,{x:x(time),y:top},{x:x(time),y:top+height},S.muted_color,.55);
  dot(ctx,{x:x(time),y:y(invariants(ex,time)[field])},color,4);
  text(ctx,'1',left-14,y(base),18,S.muted_color,'right');text(ctx,'0',left,top+height+23,18,S.muted_color);text(ctx,'1',left+width,top+height+23,18,S.muted_color,'right');
}
function overviewOpacity(group:number,stage:number,eased:number){return stage<group?0:stage===group&&group>0?eased:1;}
function overview(ctx:CanvasRenderingContext2D,stage=2,eased=1){
  ctx.save();
  const tint=(color:string,amount:string)=>{
    const weight=parseFloat(amount)/100;
    return `rgb(${[1,3,5].map(i=>Math.round(mix(parseInt(theme.BACKGROUND.slice(i,i+2),16),parseInt(color.slice(i,i+2),16),weight))).join(',')})`;
  };
  families.forEach((label,i)=>{
    const opacity=overviewOpacity(i===0?0:i<4?1:2,stage,eased);
    if(!opacity)return;
    ctx.save();ctx.globalAlpha*=opacity;
    const ex=examples[label],left=S.overview_columns[i%4],top=S.overview_rows[Math.floor(i/4)],color=S.overview_group_colors[i===0?0:i<4?1:2];
    ctx.fillStyle=tint(color,theme.PIPELINE.panel_tint);
    ctx.fillRect(left,top,S.overview_card_width,S.overview_card_height);
    ctx.strokeStyle=tint(color,theme.PIPELINE.panel_edge_tint);ctx.lineWidth=1;
    ctx.strokeRect(left+.5,top+.5,S.overview_card_width-1,S.overview_card_height-1);
    const figureLeft=left+S.overview_figure_inset,figureTop=top+S.overview_figure_top,figureWidth=S.overview_card_width-2*S.overview_figure_inset;
    ctx.fillStyle=S.overview_figure_fill;ctx.fillRect(figureLeft,figureTop,figureWidth,S.overview_figure_height);
    ctx.strokeStyle=color;ctx.lineWidth=S.overview_figure_outline_width;
    ctx.strokeRect(figureLeft,figureTop,figureWidth,S.overview_figure_height);
    // Preserve the original horizontal layout; center each complete figure vertically.
    const {angle,min,max}=overviewGeometry[i],radius=S.overview_radius;
    const x=figureLeft+figureWidth/2;
    const y=figureTop+S.overview_figure_height/2+radius*(min[1]+max[1])/2;
    diagram(ctx,ex,project(x,y,radius,angle),radius,undefined,1,false,S.overview_contact_radius);
    text(ctx,label,left+S.overview_label_left,top+S.overview_label_top,S.overview_label_size,theme.FOREGROUND,'left',true);
    ctx.restore();
  });ctx.restore();
}
function primitiveProjection(){const ex=examples.PAP,angle=Math.PI-Math.atan2(ex.endpoint[1],ex.endpoint[0]-ex.d0);return project(S.primitive_origin_x,S.primitive_origin_y,S.primitive_radius,angle);}
function primitives(ctx:CanvasRenderingContext2D){
  const ex=examples.PAP,p=primitiveProjection();diagram(ctx,ex,p,S.primitive_radius);frame(ctx);
  const q=p(jet(ex,support(ex).atoms[0]));line(ctx,{x:q.x+8,y:q.y-3},{x:q.x+35,y:q.y-17},S.reaction_color,.5);
  timeline(ctx,ex,S.primitive_origin_x-250,S.primitive_timeline_y,500);
}
function clearance(ctx:CanvasRenderingContext2D){
  const ex=examples.PPP,ts=support(ex).atoms,[start,,end]=ts,left=S.clearance_left,top=S.clearance_top,width=S.clearance_width,height=S.clearance_height;
  const points=Array.from({length:401},(_,i)=>{const t=mix(start,end,i/400),r=jet(ex,t);return {t,gap:Math.max(0,r[0]*r[0]+r[1]*r[1]-1)};});
  const max=Math.max(...points.map(q=>q.gap)),x=(t:number)=>left+width*(t-start)/(end-start),y=(gap:number)=>top+height-gap/max*height;
  line(ctx,{x:left,y:top+height},{x:left+width,y:top+height},S.grid_color,.6);
  ctx.beginPath();points.forEach((q,i)=>{if(i)ctx.lineTo(x(q.t),y(q.gap));else ctx.moveTo(x(q.t),y(q.gap));});ctx.strokeStyle=S.near_color;ctx.lineWidth=2.5;ctx.stroke();
  ts.forEach((t,i)=>{dot(ctx,{x:x(t),y:top+height},S.reaction_color,4);text(ctx,`t${i+1}`,x(t),top+height+25,20,S.muted_color,'center');});
  text(ctx,`max ${max.toExponential(1)}`,left,top-17,18,S.muted_color);
}
function fourContacts(ctx:CanvasRenderingContext2D,stage:number,progress:number){
  const p=project(S.origin_x,S.proof_curve_origin_y,S.proof_radius),radius=S.proof_radius;
  disk(ctx,p,radius);
  const pts=Array.from({length:4},(_,i)=>p([Math.cos(.48+i*.7),Math.sin(.48+i*.7)]));
  pts.forEach((q,i)=>{dot(ctx,q,S.reaction_color,6);text(ctx,`${i+1}`,q.x,q.y-28,24,S.muted_color,'center');});
  // Bands identify overlapping triples; no feasible four-contact curve is drawn.
  const y=605,left=240,dx=190;
  for(let i=0;i<4;i++){dot(ctx,{x:left+i*dx,y},S.muted_color,4);text(ctx,`γ${i+1}`,left+i*dx,y+32,25,S.muted_color,'center');}
  if(stage>=4)line(ctx,{x:left,y:y-20},{x:left+2*dx,y:y-20},S.near_color,stage===4?progress:1,5);
  if(stage>=5)line(ctx,{x:left+dx,y:y+63},{x:left+3*dx,y:y+63},S.reaction_color,stage===5?progress:1,5);
}
function arcRestriction(ctx:CanvasRenderingContext2D){
  const x=210,y=330,w=690;line(ctx,{x,y},{x:x+w,y},S.grid_color,.5);
  for(const a of [x+80,x+460])line(ctx,{x:a,y},{x:a+120,y},S.reaction_color,1,6);
  text(ctx,'Two separated arcs',x,y-60,28);text(ctx,'A free bridge cannot connect them',x,y+60,24,S.muted_color);
  line(ctx,{x:x+260,y:y-22},{x:x+310,y:y+22},S.reaction_color,1,2);line(ctx,{x:x+260,y:y+22},{x:x+310,y:y-22},S.reaction_color,1,2);
  const yy=590;line(ctx,{x,y:yy},{x:x+w,y:yy},S.grid_color,.5);
  for(const a of [x+110,x+250])dot(ctx,{x:a,y:yy},S.reaction_color,6);
  line(ctx,{x:x+400,y:yy},{x:x+600,y:yy},S.reaction_color,1,6);
  ['t₁','t₂','a'].forEach((v,i)=>text(ctx,v,[x+110,x+250,x+400][i],yy+32,24,S.muted_color,'center'));
}
export function drawCatalogue(ctx:CanvasRenderingContext2D,f:TheoryFrame){
  ctx.clearRect(0,0,1600,900);ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,1600,900);
  // Static phase assets have white plot interiors and transparent outer margins.
  if(f.kind==='regimes')return;
  const s=f.stage,e=f.eased;
  if(f.kind==='laws'&&s===6){primitives(ctx);
  }else if((f.kind==='transitions'||f.kind==='mergers')){drawTransition(ctx,f);
  }else if(f.kind==='invariants'){
    const {ex,time,rotation}=invariantState(f),radius=Math.min(S.radius,385/Math.max(ex.d0,Math.hypot(...ex.endpoint))),p=project(S.origin_x,S.origin_y,radius,rotation);
    diagram(ctx,ex,p,radius,s>=2?time:undefined);frame(ctx);
    if(s>=2){invariantPlot(ctx,ex,time,'gamma',S.invariant_plot_top,S.angular_color);text(ctx,`t / T = ${(time/ex.duration).toFixed(2)}`,1005,715,22,S.muted_color,'right',true);}
    if(s>=4)invariantPlot(ctx,ex,time,'energy',S.energy_plot_top,S.energy_color);
  }else if(f.kind==='catalogue'){
    overview(ctx,s,e);
  }else if(f.kind==='proof'){
    if(s===0||s===7){overview(ctx);return;}
    if(s<=2){const ex=examples.PPP;diagram(ctx,ex,project(S.origin_x,S.proof_curve_origin_y,S.proof_radius),S.proof_radius);
      support(ex).atoms.forEach((t,i)=>{const q=project(S.origin_x,S.proof_curve_origin_y,S.proof_radius)(jet(ex,t));text(ctx,`${i+1}`,q.x,q.y-28,24,S.muted_color,'center');});clearance(ctx);
      if(s===2){const values=support(ex).atoms.map(t=>curvature(ex,t));values.forEach((v,i)=>text(ctx,`γ${i+1} = ${v.toExponential(2)}`,170+i*280,790,22,i===1?S.near_color:S.muted_color));}
    }else if(s<6)fourContacts(ctx,s,e);else arcRestriction(ctx);
  }
}
export function catalogueAnnotations(f:TheoryFrame):Record<string,Placement>{
  const labels:Record<string,Placement>={},s=f.stage,L=S.panel_left;
  const put=(key:string,x:number,y:number,opacity=1,align:Placement['align']='left')=>{labels[key]={x,y,opacity,align};};
  if(f.kind==='laws'&&s===6){
    const ex=examples.PAP,p=primitiveProjection(),{atoms,arcs}=support(ex),a=p(jet(ex,atoms[0])),b=p(jet(ex,(arcs[0][0]+arcs[0][1])/2)),c=p(jet(ex,atoms[0]/2));
    put('primitivePoint',a.x+42,a.y-22);put('primitiveArc',b.x,b.y-50,1,'center');put('primitiveCubic',c.x+22,c.y+10);
  }else if((f.kind==='transitions'||f.kind==='mergers')){
    return transitionAnnotations(f);
  }else if(f.kind==='invariants'){
    if(s===1)put('rotationCaption',L,375);
    if(s>=2){put(s===5?'arcInvariantCaption':'angularCaption',L,275);put('angularEquation',L,340);put('angularRatio',L,S.invariant_plot_top-25,1);}
    if(s===3)put('conservedCaption',L,580);
    if(s>=4){put('energyCaption',L,555);put('energyEquation',L,605);put('energyRatio',L,S.energy_plot_top-25);}
    if(s>=2)put('invariantTime',L+S.panel_width-5,S.invariant_plot_top+S.plot_height+23);
  }else if(f.kind==='catalogue'){
    ['overviewF','overviewP','overviewA'].forEach((key,i)=>put(key,S.overview_legend_left,S.overview_legend_top+i*S.overview_legend_gap,overviewOpacity(i,s,f.eased)));
    if(s<3)['optimalPatternsQuestion','optimalPatternsScope'].forEach((key,i)=>put(key,S.overview_callout_left,S.overview_question_top+i*S.overview_question_line_gap));
  }else if(f.kind==='proof'){
    if(s===0){put('catalogueAssumptions',800,840,1,'center');}
    if(s===1||s===2){put('gapEquation',L,245);put('curvatureEquation',L,320);put('curvaturePlot',170,565);}
    if(s===2){put('lemmaCaption',L,430);put('middleInequality',L,490);put('lemmaScope',L,590);put('lemmaLaws',L,630);}
    if(s>=3&&s<=5){put('hypothetical',L,265);if(s>=4)put('firstTriple',L,390);if(s>=5){put('secondTriple',L,480);put('contradiction',L,590);}}
    if(s===6){put('onlyOneArc',L,310);put('onlyOneSide',L,490);put('negativeCurvature',L,560);put('nonnegative',L,620);put('arcProofNote',L,700);}
    if(s===7){put('catalogueAssumptions',800,840,1,'center');}

  }
  return labels;
}
