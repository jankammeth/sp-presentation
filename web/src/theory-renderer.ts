import {catalogueKinds,drawCatalogue,catalogueAnnotations} from './catalogue-renderer';
import {drawConstruction,constructionAnnotations} from './construction-renderer';
import theme from '../generated/theme.json';
import {smooth,mix,type Vec} from './model';
import {normalizationGrid,drawEndpointDomain,drawNormalization} from './normalization-renderer';
import {normalizationFrame} from './normalization-playback';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {initial,offAxis,symmetric,lerp,evaluate,bezier,localPerturbation,arcPosition,arcTimes,arcStart,arcEnd,type Point,type Curve} from './theory-model';
import {sideState,domainState,type TheoryFrame} from './theory-playback';
export {domainState} from './theory-playback';
const V=theme.RELATIVE_VIEW,N=theme.NORMALIZATION,S=theme.CONTACT_THEORY;
type XY={x:number;y:number};
export type Placement=XY&{opacity:number;align?:'left'|'center'|'right'};
const reveal=(f:TheoryFrame,stage:number)=>f.stage<stage?0:f.stage===stage?f.eased:1;
const circle=(ctx:CanvasRenderingContext2D,p:XY,r:number)=>{ctx.beginPath();ctx.arc(p.x,p.y,r,0,2*Math.PI);};
function line(ctx:CanvasRenderingContext2D,a:XY,b:XY,color:string,alpha=1,width=1,dash:number[]=[]){ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();}
function arrow(ctx:CanvasRenderingContext2D,a:XY,b:XY,color:string,alpha=1){
  line(ctx,a,b,color,alpha,1.8);const angle=Math.atan2(b.y-a.y,b.x-a.x),h=V.arrow_size;
  for(const turn of [-.4,.4])line(ctx,b,{x:b.x-h*Math.cos(angle+turn),y:b.y-h*Math.sin(angle+turn)},color,alpha,1.8);
}
function dot(ctx:CanvasRenderingContext2D,p:XY,color:string,r=S.dot_radius,open=false,opacity=1){ctx.save();ctx.globalAlpha=opacity;circle(ctx,p,r);ctx.fillStyle=open?theme.BACKGROUND:color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();ctx.restore();}
export function theoryProjection(frame:TheoryFrame){
  const zoom=frame.kind==='laws'&&frame.stage<4?reveal(frame,1):0;
  const radius=mix(N.unit_radius,S.zoom_radius,zoom),oy=mix(V.origin_y,S.zoom_origin_y,zoom);
  return {radius,zoom,origin:{x:V.origin_x,y:oy},point:(p:Point):XY=>({x:V.origin_x+p[0]*radius,y:oy-p[1]*radius})};
}
type Projection=ReturnType<typeof theoryProjection>;
function curve(ctx:CanvasRenderingContext2D,c:Curve,p:Projection,color:string,alpha=1,start=0,end=1,width=S.line_width){
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.beginPath();
  for(const controls of bezier(c,start,end)){
    const [a,b,c,d]=controls.map(p.point);ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
  }
  ctx.stroke();ctx.restore();
}
function base(ctx:CanvasRenderingContext2D,p:Projection,domain=0,showRadius=true){
  ctx.save();ctx.beginPath();ctx.rect(V.frame_left,V.frame_top,V.frame_width,V.frame_height);ctx.clip();
  drawEndpointDomain(ctx,p.origin,p.radius,domain);
  for(const {a,b,major} of normalizationGrid())line(ctx,a,b,N.axis_color,(major?N.grid_major_opacity:N.grid_minor_opacity)*(1-p.zoom),N.grid_width);
  line(ctx,{x:V.frame_left+20,y:p.origin.y},{x:V.frame_left+V.frame_width-20,y:p.origin.y},N.axis_color,N.axis_opacity);
  line(ctx,{x:p.origin.x,y:V.frame_top+30},{x:p.origin.x,y:V.frame_top+V.frame_height-30},N.axis_color,N.axis_opacity);
  circle(ctx,p.origin,p.radius);ctx.fillStyle=V.ball_color;ctx.globalAlpha=V.ball_fill_opacity;ctx.fill();ctx.globalAlpha=V.section_opacity;ctx.strokeStyle=V.ball_color;ctx.lineWidth=V.ball_width;ctx.stroke();ctx.globalAlpha=1;
  if(showRadius){
    const edge=p.point(S.radius_direction as Point);
    line(ctx,p.origin,edge,V.radius_color,V.radius_opacity*(1-p.zoom),V.radius_width);
  }
  dot(ctx,p.origin,theme.FOREGROUND,V.origin_radius);ctx.restore();
}
function border(ctx:CanvasRenderingContext2D){ctx.save();ctx.globalAlpha=theme.SCENE_FRAME.opacity;ctx.strokeStyle=theme.SCENE_FRAME.stroke;ctx.lineWidth=theme.SCENE_FRAME.width;ctx.strokeRect(V.frame_left,V.frame_top,V.frame_width,V.frame_height);ctx.restore();}
function endpoints(ctx:CanvasRenderingContext2D,p:Projection,a:Point,b:Point){dot(ctx,p.point(a),S.near_color,V.endpoint_radius);dot(ctx,p.point(b),S.near_color,V.endpoint_radius,true);}
export function lawTime(f:TheoryFrame){
  if(f.stage===1)return mix(.28,.5,f.progress);
  if(f.stage===2||f.stage===3)return mix(.3,.7,f.progress);
  if(f.stage===4)return mix(.25,.5,smooth((f.progress-.35)/.65));
  return .5;
}
function clock(ctx:CanvasRenderingContext2D,time:number,arc=false){
  ctx.save();ctx.fillStyle=theme.MUTED;ctx.font=`400 ${S.caption_size}px "${theme.MONO_FONT}"`;ctx.textAlign='right';ctx.fillText(`${arc?'t':'t / T'} = ${time.toFixed(2)}${arc?' s':''}`,V.frame_left+V.frame_width-24,V.frame_top+V.frame_height-24);ctx.restore();
}
function shadeSide(ctx:CanvasRenderingContext2D,p:Projection,c:Curve,opacity:number){
  const a=evaluate(c,0),b=evaluate(c,1),v:Point=[b[0]-a[0],b[1]-a[1]],length=Math.hypot(...v),n:Point=[v[1]/length,-v[0]/length];
  const first:Point=[a[0]-v[0]*2,a[1]-v[1]*2],last:Point=[b[0]+v[0]*2,b[1]+v[1]*2];
  ctx.save();ctx.globalAlpha=opacity*S.side_opacity;ctx.fillStyle=S.near_color;ctx.beginPath();
  [first,last,[last[0]+10*n[0],last[1]+10*n[1]],[first[0]+10*n[0],first[1]+10*n[1]]].forEach((q,i)=>{const r=p.point(q as Point);if(i)ctx.lineTo(r.x,r.y);else ctx.moveTo(r.x,r.y);});ctx.closePath();ctx.fill();ctx.restore();
}
function derivativePlot(ctx:CanvasRenderingContext2D,order:number,top:number,time:number,opacity:number){
  if(!opacity)return;
  const left=S.plot_left,width=S.plot_width,height=S.plot_height,cy=top+height/2;
  const values=Array.from({length:121},(_,i)=>evaluate(symmetric.near,.2+.6*i/120,order)[1]);
  const scale=(height/2-8)/Math.max(...values.map(Math.abs));
  const x=(t:number)=>left+(t-.2)/.6*width,y=(v:number)=>cy-v*scale;
  ctx.save();ctx.globalAlpha=opacity;line(ctx,{x:left,y:cy},{x:left+width,y:cy},N.axis_color,.35);
  line(ctx,{x:x(.5),y:top},{x:x(.5),y:top+height},theme.MUTED,.25,1,S.dash);
  for(const [start,end] of [[.2,.5],[.5,.8]]){
    ctx.beginPath();for(let i=0;i<=60;i++){const t=mix(start,end,i/60),v=evaluate(symmetric.near,t,order,i===60?'left':'right')[1];if(i)ctx.lineTo(x(t),y(v));else ctx.moveTo(x(t),y(v));}
    ctx.strokeStyle=order===3?S.reaction_color:S.near_color;ctx.lineWidth=2;ctx.stroke();
  }
  line(ctx,{x:x(time),y:top},{x:x(time),y:top+height},theme.MUTED,.45,1);
  if(order===3){const lo=evaluate(symmetric.near,.5,3,'left')[1],hi=evaluate(symmetric.near,.5,3,'right')[1];dot(ctx,{x:x(.5),y:y(lo)},S.reaction_color,3.5,true);dot(ctx,{x:x(.5),y:y(hi)},S.reaction_color,3.5);}
  dot(ctx,{x:x(time),y:y(evaluate(symmetric.near,time,order)[1])},order===3?S.reaction_color:S.near_color,3.5);
  ctx.restore();
}
export function physicalDrawing(ctx:CanvasRenderingContext2D){
  const d=new WebsiteDrawing(ctx);d.width=1600;d.height=900;d.center=[0,0,0];d.azimuth=V.azimuth;d.elevation=V.elevation;d.scale=S.drone_scale;d.frameOffset=[V.origin_x-800,10];return d;
}
function physical(ctx:CanvasRenderingContext2D,f:TheoryFrame){
  const d=physicalDrawing(ctx),t=lawTime(f),alpha=smooth(f.progress/.35);
  ctx.save();ctx.globalAlpha=alpha;
  const ground:Vec[]=[[-1.15,-.9,-.12],[1.15,-.9,-.12],[1.15,.9,-.12],[-1.15,.9,-.12],[-1.15,-.9,-.12]];
  d.line(ground,N.axis_color,.23);
  for(let x=-1;x<=1;x+=.25)d.line([[x,-.9,-.12],[x,.9,-.12]],N.axis_color,.12);
  for(let y=-.75;y<=.9;y+=.25)d.line([[-1.15,y,-.12],[1.15,y,-.12]],N.axis_color,.12);
  const positions=[1,-1].map(sign=>{const r=evaluate(symmetric.near,t);return [sign*r[0]/2,sign*r[1]/2,0] as Vec;});
  for(const [i,sign] of [1,-1].entries()){
    ctx.beginPath();for(const controls of bezier(symmetric.near,0,t)){
      const [a,b,c,e]=controls.map(p=>d.project([sign*p[0]/2,sign*p[1]/2,0]));ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
    }
    ctx.strokeStyle=theme.ROBOT_COLORS[i];ctx.globalAlpha=alpha*.7;ctx.lineWidth=2;ctx.stroke();
    d.ring(positions[i],.5,theme.ROBOT_COLORS[i],.35,'xy',true);
  }
  d.line(positions,theme.MUTED,.6,1.5,S.dash);
  positions.map((p,i)=>({p,i,depth:d.project(p).depth})).sort((a,b)=>a.depth-b.depth).forEach(({p,i})=>d.drone(p,0,theme.ROBOT_COLORS[i],S.drone_size,t));
  const jumpAlpha=smooth((f.progress-.8)/.2);
  for(const [i,sign] of [1,-1].entries())arrow(ctx,d.project(positions[i]),d.project([positions[i][0],positions[i][1]+sign*.46,0]),S.reaction_color,jumpAlpha);
  ctx.restore();clock(ctx,t);
}
export function drawTheory(ctx:CanvasRenderingContext2D,f:TheoryFrame){
  if(f.kind==='construction')return drawConstruction(ctx,f);
  if(catalogueKinds.includes(f.kind)||f.kind==='laws'&&f.stage===6){
    if(f.kind==='invariants'&&f.stage===0)return drawTheory(ctx,{kind:'laws',stage:5,progress:1,eased:1});
    return drawCatalogue(ctx,f);
  }
  ctx.clearRect(0,0,1600,900);
  const p=theoryProjection(f),s=f.stage,e=f.eased;
  if(f.kind==='laws'&&s===4){ctx.save();ctx.beginPath();ctx.rect(V.frame_left,V.frame_top,V.frame_width,V.frame_height);ctx.clip();physical(ctx,f);ctx.restore();border(ctx);return;}
  if(f.kind==='domain')drawNormalization(ctx,normalizationFrame(4),{trajectoryOpacity:domainState(f).trajectoryOpacity,endpoints:false,showRadius:false});
  else base(ctx,p,0,f.kind!=='side');
  ctx.save();ctx.beginPath();ctx.rect(V.frame_left,V.frame_top,V.frame_width,V.frame_height);ctx.clip();
  if(f.kind==='domain'){
    const state=domainState(f);
    const endpointColor=S.near_color;
    line(ctx,p.point(state.a),p.point(state.b),S.near_color,state.chordOpacity,S.line_width);
    if(s>=1){ctx.save();circle(ctx,p.origin,p.radius);ctx.clip();line(ctx,p.point(state.a),p.point(state.b),S.reaction_color,1,S.emphasis_width);ctx.restore();}
    // Filled initial and open final markers; the chord has no moving cursor.
    dot(ctx,p.point(state.a),endpointColor,V.endpoint_radius);dot(ctx,p.point(state.b),endpointColor,V.endpoint_radius,true);
  }else if(f.kind==='side'){
    const {pair}=sideState(f),a=evaluate(pair.near,0),b=evaluate(pair.near,1);
    if(s>=1)shadeSide(ctx,p,pair.near,s===1?e:1);
    line(ctx,p.point(a),p.point(b),theme.MUTED,.4,1,S.dash);
    const end=s===0?e:1;
    curve(ctx,pair.near,p,S.near_color,1,0,end);curve(ctx,pair.far,p,S.far_color,s===3?1-e:1,0,end);
    endpoints(ctx,p,a,b);
    dot(ctx,p.point(evaluate(pair.near,.5)),V.contact_color,4,false,end);if(s<3||e<1)dot(ctx,p.point(evaluate(pair.far,.5)),S.far_color,4,false,s===3?1-e:end);
  }else if(f.kind==='cubic'){
    curve(ctx,symmetric.near,p,S.near_color,s===0?1:S.ghost_opacity);
    if(s>=1)curve(ctx,symmetric.near,p,S.near_color,s===1?e:1,0,.5,S.emphasis_width);
    if(s===2||s===3&&e<1){
      const amount=s===2?Math.sin(Math.PI*.5*f.progress):1-e;
      ctx.save();ctx.strokeStyle=S.variation_color;ctx.lineWidth=2;ctx.setLineDash(S.dash);ctx.beginPath();
      for(let i=0;i<=80;i++){const t=.08+.29*i/80,q=p.point(lerp(evaluate(symmetric.near,t),localPerturbation(t),amount));if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}ctx.stroke();ctx.restore();
    }
    endpoints(ctx,p,initial,evaluate(symmetric.near,1));dot(ctx,p.point(evaluate(symmetric.near,.5)),V.contact_color,V.contact_radius);
  }else if(f.kind==='laws'){
    if(s===5){
      ctx.save();ctx.strokeStyle=S.reaction_color;ctx.globalAlpha=smooth(f.progress/.25);ctx.lineWidth=S.emphasis_width;ctx.beginPath();
      ctx.arc(p.origin.x,p.origin.y,p.radius,-arcStart,-arcEnd,arcEnd>arcStart);ctx.stroke();ctx.restore();
      const time=mix(arcTimes[0],arcTimes[1],smooth((f.progress-.25)/.75)),q=arcPosition(time);
      line(ctx,p.origin,p.point(q),S.reaction_color,.35,1,S.dash);dot(ctx,p.point(q),S.reaction_color,6);
      for(const angle of [arcStart,arcEnd])dot(ctx,p.point([Math.cos(angle),Math.sin(angle)]),S.reaction_color,4);
      clock(ctx,time,true);
    }else{
      curve(ctx,symmetric.near,p,S.near_color,1);endpoints(ctx,p,initial,evaluate(symmetric.near,1));
      const contact=p.point(evaluate(symmetric.near,.5)),time=lawTime(f);dot(ctx,contact,V.contact_color,V.contact_radius);
      if(s>=1){
        line(ctx,p.origin,contact,theme.MUTED,.35,1,S.dash);
        arrow(ctx,contact,{x:contact.x-S.velocity_length,y:contact.y},S.near_color,reveal(f,1));
        dot(ctx,p.point(evaluate(symmetric.near,time)),S.near_color,4);clock(ctx,time);
      }
      if(s>=2)arrow(ctx,contact,{x:contact.x,y:contact.y+S.acceleration_length},S.near_color,reveal(f,2));
      if(s>=3)arrow(ctx,{x:contact.x+36,y:contact.y},{x:contact.x+36,y:contact.y-S.jump_length},S.reaction_color,reveal(f,3));
    }
  }
  ctx.restore();border(ctx);
  if(f.kind==='side'){
    const {pair,costsOpacity}=sideState(f);
    for(const [i,c,color] of [[0,pair.near,S.near_color],[1,pair.far,S.far_color]] as const){
      const y=S.cost_top+S.cost_bar_offset+i*S.cost_row;
      line(ctx,{x:S.panel_left,y},{x:S.panel_left+S.cost_bar_width*c.cost/offAxis.far.cost,y},color,costsOpacity,S.cost_bar_height);
    }
  }
  if(f.kind==='laws'&&s>=2&&s<=3){derivativePlot(ctx,2,S.acceleration_plot_top,lawTime(f),reveal(f,2));if(s===3)derivativePlot(ctx,3,S.jerk_plot_top,lawTime(f),e);}
}
export function theoryAnnotations(f:TheoryFrame):Record<string,Placement>{
  if(f.kind==='construction')return constructionAnnotations(f);
  if(catalogueKinds.includes(f.kind)||f.kind==='laws'&&f.stage===6){
    if(f.kind==='invariants'&&f.stage===0)return theoryAnnotations({kind:'laws',stage:5,progress:1,eased:1});
    return catalogueAnnotations(f);
  }
  const labels:Record<string,Placement>={},p=theoryProjection(f),s=f.stage,e=f.eased;
  const put=(key:string,x:number,y:number,opacity=1,align:Placement['align']='left')=>labels[key]={x,y,opacity,align};
  const at=(key:string,point:Point,dx=0,dy=0,opacity=1,align:Placement['align']='center')=>{const q=p.point(point);put(key,q.x+dx,q.y+dy,opacity,align);};
  if(!(f.kind==='laws'&&s===4)){
    if(f.kind!=='side'&&f.kind!=='domain')at('unit',[S.radius_direction[0]/2,S.radius_direction[1]/2],S.radius_label_dx,0,1-p.zoom);
  }
  if(f.kind==='domain'){
    const state=domainState(f);
    at('initial',state.a,0,N.coordinate_gap);at('freeTerminal',state.b,-N.endpoint_gap,0,1,'right');
    put('freeCaption',S.panel_left,S.free_caption_y,state.textOpacity);
    put('freeEquation',S.panel_left,S.free_equation_y,state.textOpacity);
    put(state.distance<1?'blocked':'clear',V.frame_left+S.free_status_inset,V.frame_top+V.frame_height-S.free_status_bottom,state.chordOpacity);
  }else if(f.kind==='side'){
    const {pair,symmetric,costsOpacity}=sideState(f),a=evaluate(pair.near,0),b=evaluate(pair.near,1);
    at('initial',a,0,32);at('terminal',b,-24,-25,1,'right');
    at(symmetric?'upper':'near',evaluate(pair.near,.5),0,-30,s===0?e:1);at(symmetric?'lowerRoute':'far',evaluate(pair.far,.5),0,30,s===3?1-e:s===0?e:1);
    if(s===2&&!symmetric)at('symmetryMove',b,S.symmetry_label_dx,S.symmetry_label_dy,1,'right');
    put('effortCaption',S.panel_left,S.cost_caption_y,costsOpacity);put('effortEquation',S.panel_left,S.cost_equation_y,costsOpacity);
  }else if(f.kind==='cubic'){
    at('initial',initial,0,32);at('terminal',evaluate(symmetric.near,1),-24,-25,1,'right');
    if(s>=1){at('freePiece',evaluate(symmetric.near,.22),0,-44,s===2?0:s===3?e:reveal(f,1));put('freeCondition',S.panel_left,300,reveal(f,1));}
    if(s===2){at('variation',localPerturbation(.23),0,-34,e);put('variationCaption',S.panel_left,380,e);}
    if(s>=3)put('stationary',S.panel_left,390,reveal(f,3));
    if(s>=4){put('fourth',S.panel_left,490,e);put('cubic',S.panel_left,585,e);}
  }else{
    if(s===0){at('initial',initial,0,32);at('terminal',evaluate(symmetric.near,1),-24,-25,1,'right');}
    if(s>=1&&s<4){
      const c=p.point(evaluate(symmetric.near,.5));put('velocity',c.x-S.velocity_length*.65,c.y-28,reveal(f,1),'center');put('tangent',S.panel_left,265,reveal(f,1));
      if(s>=2){put('acceleration',S.panel_left,352,reveal(f,2));put('accelerationLabel',S.plot_left,S.acceleration_plot_top-22,reveal(f,2));put('accelerationTime',S.plot_left+S.plot_width/2,S.acceleration_plot_top+S.plot_height+S.plot_time_label_gap,reveal(f,2),'center');put('accelerationAxis',S.plot_left+S.plot_width+15,S.acceleration_plot_top+S.plot_height/2,reveal(f,2));}
      if(s>=3){put('jump',S.panel_left,585,e);put('positive',S.panel_left+330,585,e);put('jerkLabel',S.plot_left,S.jerk_plot_top-22,e);put('reaction',c.x+55,c.y-S.jump_length*.6,e);put('jerkTime',S.plot_left+S.plot_width/2,S.jerk_plot_top+S.plot_height+S.plot_time_label_gap,e,'center');put('jerkAxis',S.plot_left+S.plot_width+15,S.jerk_plot_top+S.plot_height/2,e);}
    }else if(s===4){
      put('pairCaption',S.panel_left,345,smooth(f.progress/.3));put('pairLaw',S.panel_left,420,smooth((f.progress-.75)/.25));put('pairNote',S.panel_left,490,smooth((f.progress-.75)/.25));
      const d=physicalDrawing(null as any),t=lawTime(f),r=evaluate(symmetric.near,t);
      for(const [i,sign] of [1,-1].entries()){const q=d.project([sign*r[0]/2,sign*r[1]/2,0]);put(i===0?'robot1':'robot2',q.x+75,q.y-20,smooth(f.progress/.35));}
    }else if(s===5){
      put('arcCaption',S.panel_left,325,smooth(f.progress/.25));put('arcEquation',S.panel_left,402,smooth(f.progress/.25));put('arcDensity',S.panel_left,490,smooth(f.progress/.25));
      at('arcA',[Math.cos(arcStart),Math.sin(arcStart)],-25,-25);at('arcB',[Math.cos(arcEnd),Math.sin(arcEnd)],25,-25);
    }
  }
  return labels;
}
