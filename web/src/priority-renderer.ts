import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {priorityClip as clip,priorityPosition,priorityBeziers,evidence,type Vec,type PriorityRobot} from './priority-model';
import type {PriorityFrame} from './priority-playback';
import scalingMath from '../generated/contact-scaling-labels.json';
const P=theme.PRIORITY_PLANNING,C=theme.CONTACT_SCALING,F=theme.SCENE_FRAME;
type Labels=Record<string,CanvasImageSource>;
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,size=P.small_size,color=theme.FOREGROUND,align:CanvasTextAlign='left'){
  ctx.font=`300 ${size}px "${theme.SANS_FONT}"`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);
}
function mono(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,size=P.small_size,color=theme.FOREGROUND,align:CanvasTextAlign='left'){
  ctx.font=`400 ${size}px "${theme.MONO_FONT}"`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);
}
function label(ctx:CanvasRenderingContext2D,images:Labels,id:string,x:number,y:number,size=C.label_size,align='center',rotation=0){
  const image=images[id],math=(scalingMath as Record<string,{widthEm:number;heightEm:number}>)[id];
  if(!image||!math)return;
  const w=math.widthEm*size,h=math.heightEm*size;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.drawImage(image,align==='left'?0:align==='right'?-w:-w/2,-h/2,w,h);ctx.restore();
}
function line(ctx:CanvasRenderingContext2D,points:number[][],color:string,width=1,dash:number[]=[]){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
function dot(ctx:CanvasRenderingContext2D,p:number[],r:number,color:string,open=false){
  ctx.beginPath();ctx.arc(p[0],p[1],r,0,Math.PI*2);ctx.fillStyle=open?theme.BACKGROUND:color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.stroke();
}
function scene(ctx:CanvasRenderingContext2D,f:PriorityFrame){
  const [left,top,w,h]=P.frame,d=new WebsiteDrawing(ctx);
  d.width=w;d.height=h;d.frameOffset=[left,top];d.scale=P.scale;d.center=[0,0,0];d.azimuth=0;d.elevation=-Math.PI/2;
  const project=(p:Vec)=>{const q=d.project(p);return [q.x,q.y];};
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  for(const x of [-3,-2,-1,0,1,2,3])d.line([[x,-3.25,0],[x,3.25,0]],theme.GRID,P.grid_opacity);
  for(const y of [-3,-2,-1,0,1,2,3])d.line([[-3.25,y,0],[3.25,y,0]],theme.GRID,P.grid_opacity);
  const path=(robot:PriorityRobot,color:string,alpha:number,width:number,end=clip.duration,dash:number[]=[])=>{
    ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();priorityBeziers(robot,end).forEach((points,i)=>{
      const [a,b,c,e]=points.map(project);if(!i)ctx.moveTo(a[0],a[1]);ctx.bezierCurveTo(...[...b,...c,...e] as [number,number,number,number,number,number]);
    });ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.restore();
  };
  for(let i=0;i<clip.robots.length;i++){
    if(!f.flight&&i>f.rank)continue;
    const color=P.colors[i],active=!f.flight&&i===f.rank,robot=clip.robots[i];
    if(active){
      if(f.step>0)path(clip.planning[i][0].robot,theme.MUTED,P.reference_opacity,1.5,clip.duration,P.reference_dash);
      // Opacity changes between two saved iterates. No interpolated path is evaluated.
      if(f.mix<1)path(f.before.robot,color,1-f.mix,P.path_width);
      path(f.after.robot,color,f.mix,P.path_width,clip.duration*f.reveal);
    }else path(robot,color,P.fixed_opacity,P.fixed_width);
    for(const t of [0,clip.duration])dot(ctx,project(priorityPosition(robot,t)),P.endpoint_radius,color,t>0);
    const a=project(priorityPosition(robot,0));mono(ctx,String(i+1),a[0]-13,a[1]-16,P.small_size,color,'right');
  }
  if(!f.flight){
    for(const [state,alpha] of [[f.before,1-f.mix],[f.after,f.mix]] as const){
      if(alpha<=0)continue;ctx.save();ctx.globalAlpha=alpha;
      for(const c of state.contacts){
        const a=project(priorityPosition(state.robot,c.time)),b=project(priorityPosition(clip.robots[c.obstacle],c.time));
        line(ctx,[a,b],P.contact_color,P.contact_width);dot(ctx,a,P.contact_radius,P.contact_color);dot(ctx,b,P.contact_radius,P.contact_color);
      }ctx.restore();
    }
  }else{
    for(let i=0;i<clip.robots.length;i++){
      const robot=clip.robots[i],time=f.time!,color=P.colors[i],p=priorityPosition(robot,time),v=priorityPosition(robot,time===0?.0001:time===clip.duration?time-.0001:time,1);
      path(robot,color,1,P.path_width,time);d.ring(p,clip.separation/2,color,P.safety_opacity,'xy');
      d.drone(p,Math.atan2(v[1],v[0]),color,P.drone_size,time);
    }
  }
  ctx.restore();
  // Match the inward CSS border and 1.3 line-height on slides 6–7.
  ctx.save();const edge=Math.round(F.width),labelGap=F.label_inset+F.label_size*1.3/2;
  ctx.strokeStyle=F.stroke;ctx.globalAlpha=F.opacity;ctx.lineWidth=edge;
  ctx.strokeRect(left+edge/2,top+edge/2,w-edge,h-edge);ctx.globalAlpha=1;
  mono(ctx,f.flight?'6 robots':`Robot ${f.rank+1} / 6`,left+F.label_inset,top+labelGap,F.label_size,theme.MUTED);
  const count=f.after.contacts.length;
  mono(ctx,f.flight?`t = ${f.time!.toFixed(2)} s`:`${count} contact${count===1?'':'s'}`,left+w-F.label_inset,top+labelGap,F.label_size,theme.MUTED,'right');
  ctx.restore();
}
function marker(ctx:CanvasRenderingContext2D,x:number,y:number,color:string,square:boolean){
  const r=C.marker_radius;ctx.beginPath();if(square)ctx.rect(x-r,y-r,2*r,2*r);else ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=C.marker_width;ctx.stroke();
}
function charts(ctx:CanvasRenderingContext2D,images:Labels){
  const data=evidence.fleet,[left,top,w,h]=P.plot,[lo,hi]=P.limits,xmin=2,xmax=20;
  const x=(v:number)=>left+w*(.03+.94*(v-xmin)/(xmax-xmin)),y=(v:number)=>top+h*(1-Math.log(v/lo)/Math.log(hi/lo));
  ctx.fillStyle=theme.PLOT.background;ctx.fillRect(left,top,w,h);
  // Match the comparison plots: four inward-ticked edges and outlined math.
  // Coordinates keep archived milliseconds; labels express the same times in seconds.
  for(let exponent=Math.floor(Math.log10(lo));exponent<=Math.ceil(Math.log10(hi));exponent++)for(let k=1;k<10;k++){
    const v=k*10**exponent;if(v<lo||v>hi)continue;
    const at=y(v),length=theme.PLOT.tick_length*(k===1?1:.5);
    line(ctx,[[left,at],[left+length,at]],theme.PLOT.stroke,theme.PLOT.width);
    line(ctx,[[left+w,at],[left+w-length,at]],theme.PLOT.stroke,theme.PLOT.width);
    if(k===1&&P.ticks.includes(v))label(ctx,images,`power:${exponent-3}`,left-C.tick_gap,at,C.tick_size,'right');
  }
  for(const v of [2,6,10,14,20]){
    line(ctx,[[x(v),top],[x(v),top+theme.PLOT.tick_length]],theme.PLOT.stroke,theme.PLOT.width);
    line(ctx,[[x(v),top+h],[x(v),top+h-theme.PLOT.tick_length]],theme.PLOT.stroke,theme.PLOT.width);
    label(ctx,images,`tick:${v}`,x(v),top+h+C.x_tick_gap,C.tick_size);
  }
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  for(const method of ['scp','sci'] as const){
    const points=data[method],color=method==='sci'?C.sci_color:C.scp_color;
    for(const [low,high,opacity] of [['q025','q975',P.outer_band_opacity],['q25','q75',C.band_opacity]] as const){
      const band=[...points.map(r=>[x(r.x),y(r[high])]),...points.toReversed().map(r=>[x(r.x),y(r[low])])];
      ctx.save();ctx.globalAlpha*=opacity;ctx.beginPath();band.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.restore();
    }
    line(ctx,points.map(r=>[x(r.x),y(r.median)]),color,C.line_width);for(const r of points)marker(ctx,x(r.x),y(r.median),color,method==='sci');
  }ctx.restore();ctx.strokeStyle=theme.PLOT.stroke;ctx.lineWidth=theme.PLOT.width;ctx.strokeRect(left,top,w,h);
  label(ctx,images,'fleet',left+w/2,top+h+C.axis_gap);
  label(ctx,images,'time',left-C.y_label_gap,top+h/2,C.label_size,'center',-Math.PI/2);
  text(ctx,'Median / IQR / 95%',left+w-P.band_note_inset[0],top+h-P.band_note_inset[1],C.label_size,theme.MUTED,'right');
  for(const [i,id,color] of [[0,'sci',C.sci_color],[1,'scp',C.scp_color]] as const){
    const a=left+C.legend_inset[0]+i*C.legend_spacing,b=top+C.legend_inset[1];
    line(ctx,[[a,b],[a+C.legend_swatch,b]],color,C.line_width);marker(ctx,a+C.legend_swatch/2,b,color,id==='sci');
    label(ctx,images,id,a+C.legend_swatch+C.legend_key_gap,b,C.label_size,'left');
  }
}
export function drawPriority(ctx:CanvasRenderingContext2D,f:PriorityFrame,images:Labels={}){
  ctx.clearRect(0,0,1600,900);ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,1600,900);scene(ctx,f);
  charts(ctx,images);
}
