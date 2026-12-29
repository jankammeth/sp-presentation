import theme from '../generated/theme.json';
import archive from '../../assets/helix-scaling/helix-scaling-data.json';
import extension from '../../assets/cornell-helix-scaling/measurements.json';
import scp from '../../assets/cornell-helix-scp/measurements.json';
const H=theme.HELIX_SCALING,P=theme.PLOT,C=theme.FLEET_SCALING;
const cornellStyle={...H,...theme.CORNELL_SCALING};
export const helixScaling=archive;
export const cornellHelixScalingCases=[...extension.cases,...archive.cases].filter(p=>p.robots!==10).sort((a,b)=>a.robots-b.robots);
const cornellScpCases=scp.cases.filter(p=>p.robots!==10);
const comparedSCP=cornellScpCases.find(p=>p.robots===20)!;
const comparedSCI=cornellHelixScalingCases.find(p=>p.robots===comparedSCP.robots)!;
export const cornellSpeedup={robots:comparedSCP.robots,ratio:comparedSCP.planning_seconds/comparedSCI.planning_seconds};
export const cornellSpeedupLabel=`${Math.round(cornellSpeedup.ratio).toLocaleString('en-US')}× speedup`;
type TimingCase={robots:number;planning_seconds:number};
type ScalingCase=TimingCase&{contacts:number;interacting_robots:number};
type Box=number[];
const superscript=(value:number)=>String(value).split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]??'⁻').join('');
const power=(exponent:number)=>`10${superscript(exponent)}`;
const logMap=(v:number,limits:number[],start:number,length:number)=>start+Math.log10(v/limits[0])/Math.log10(limits[1]/limits[0])*length;
const x=(n:number,b:Box=H.time_frame,limits=H.x_limits)=>logMap(n,limits,b[0],b[2]);
const y=(v:number,b:Box,limits:number[])=>logMap(v,limits,b[1]+b[3],-b[3]);
function text(ctx:CanvasRenderingContext2D,value:string,a:number,b:number,size=H.tick_size,color=theme.FOREGROUND,align:CanvasTextAlign='left',mono=false){
  ctx.font=`${mono?400:300} ${size}px "${mono?theme.MONO_FONT:theme.SANS_FONT}"`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,a,b);
}
function line(ctx:CanvasRenderingContext2D,points:number[][],color:string,width:number){
  ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function marker(ctx:CanvasRenderingContext2D,a:number,b:number,color:string,shape:string){
  const r=H.marker_radius;ctx.beginPath();
  if(shape==='square')ctx.rect(a-r,b-r,2*r,2*r);
  else if(shape==='triangle'){ctx.moveTo(a,b-r*1.3);ctx.lineTo(a+r*1.2,b+r);ctx.lineTo(a-r*1.2,b+r);ctx.closePath();}
  else ctx.arc(a,b,r,0,2*Math.PI);
  ctx.fillStyle=P.background;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=H.marker_width;ctx.stroke();
}
function axes(ctx:CanvasRenderingContext2D,b:Box,limits:number[],major:number[],bottom=false,style=H){
  const [left,top,w,h]=b,right=left+w;
  ctx.fillStyle=P.background;ctx.fillRect(left,top,w,h);ctx.strokeStyle=P.stroke;ctx.lineWidth=P.width;ctx.strokeRect(left,top,w,h);
  for(let e=Math.floor(Math.log10(style.x_limits[0]));e<=Math.ceil(Math.log10(style.x_limits[1]));e++)for(let k=1;k<10;k++){
    const n=k*10**e;if(n<style.x_limits[0]||n>style.x_limits[1])continue;
    const len=P.tick_length*(k===1?1:.5),a=x(n,b,style.x_limits);
    line(ctx,[[a,top],[a,top+len]],P.stroke,P.width);line(ctx,[[a,top+h],[a,top+h-len]],P.stroke,P.width);
  }
  for(let e=Math.floor(Math.log10(limits[0]));e<=Math.ceil(Math.log10(limits[1]));e++)for(let k=1;k<10;k++){
    const v=k*10**e;if(v<limits[0]||v>limits[1])continue;
    const len=P.tick_length*(k===1?1:.5),at=y(v,b,limits);
    line(ctx,[[left,at],[left+len,at]],P.stroke,P.width);line(ctx,[[right,at],[right-len,at]],P.stroke,P.width);
    if(k===1&&major.includes(e))text(ctx,power(e),left-H.tick_gap,at,H.tick_size,theme.FOREGROUND,'right');
  }
  if(bottom){
    style.x_ticks.forEach(n=>text(ctx,power(Math.log10(n)),x(n,b,style.x_limits),style.x_tick_y,H.tick_size,theme.FOREGROUND,'center'));
    const mid=left+w/2;ctx.font=`300 ${H.label_size}px "${theme.SANS_FONT}"`;
    const label='Fleet size ',width=ctx.measureText(label).width,nwidth=ctx.measureText('N').width;
    text(ctx,label,mid-(width+nwidth)/2,style.x_label_y,H.label_size);
    ctx.font=`italic 300 ${H.label_size}px "${theme.SANS_FONT}"`;ctx.fillText('N',mid+(width-nwidth)/2,style.x_label_y);
  }
}
function series(ctx:CanvasRenderingContext2D,key:'planning_seconds'|'contacts'|'interacting_robots',b:Box,limits:number[],color:string,shape:string,style=H,cases:ScalingCase[]=archive.cases){
  const points=cases.map(p=>[x(p.robots,b,style.x_limits),y(p[key],b,limits)]);
  line(ctx,points,color,H.line_width);points.forEach(([a,b])=>marker(ctx,a,b,color,shape));
}
function timingSeries(ctx:CanvasRenderingContext2D,cases:TimingCase[],color:string,shape:string){
  const style=cornellStyle,b=style.time_frame;
  const points=cases.map(p=>[x(p.robots,b,style.x_limits),y(p.planning_seconds,b,style.time_limits)]);
  line(ctx,points,color,H.line_width);points.forEach(([a,b])=>marker(ctx,a,b,color,shape));
}
function legend(ctx:CanvasRenderingContext2D,label:string,a:number,b:number,color:string,shape:string){
  line(ctx,[[a,b],[a+H.swatch_width,b]],color,H.line_width);marker(ctx,a+H.swatch_width/2,b,color,shape);
  text(ctx,label,a+H.swatch_width+H.key_gap,b,H.label_size);
}
function speedup(ctx:CanvasRenderingContext2D,progress:number){
  if(progress<=0)return;
  const style=cornellStyle,S=style.speedup,b=style.time_frame;
  const a=x(cornellSpeedup.robots,b,style.x_limits);
  const upper=y(comparedSCP.planning_seconds,b,style.time_limits)+S.endpoint_gap;
  const lower=y(comparedSCI.planning_seconds,b,style.time_limits)-S.endpoint_gap;
  ctx.save();ctx.globalAlpha*=progress;
  line(ctx,[[a,upper],[a,lower]],S.color,S.line_width);
  for(const [tip,direction] of [[upper,1],[lower,-1]]){
    ctx.beginPath();ctx.moveTo(a,tip);ctx.lineTo(a-S.head_width/2,tip+direction*S.head_length);ctx.lineTo(a+S.head_width/2,tip+direction*S.head_length);ctx.closePath();ctx.fillStyle=S.color;ctx.fill();
  }
  text(ctx,cornellSpeedupLabel,a+S.label_gap,(upper+lower)/2,S.label_size,S.color);
  ctx.restore();
}
function callout(ctx:CanvasRenderingContext2D,n:number,progress:number,timeOnly=false){
  if(progress<=0)return;
  const style=timeOnly?cornellStyle:H;
  const point=archive.cases.find(p=>p.robots===n)!,a=x(n,style.time_frame,style.x_limits),at=y(point.planning_seconds,style.time_frame,style.time_limits),r=C.callout_ring_radius;
  const total=C.callout_ring_seconds+C.callout_leader_seconds+C.callout_label_seconds;
  const ring=Math.min(1,progress*total/C.callout_ring_seconds);
  const leader=Math.max(0,Math.min(1,(progress*total-C.callout_ring_seconds)/C.callout_leader_seconds));
  const label=Math.max(0,Math.min(1,(progress*total-C.callout_ring_seconds-C.callout_leader_seconds)/C.callout_label_seconds));
  for(const b of timeOnly?[at]:[at,y(point.contacts,H.count_frame,H.count_limits)]){
    ctx.beginPath();ctx.arc(a,b,r,-Math.PI/2,-Math.PI/2+ring*2*Math.PI);ctx.strokeStyle=C.callout_color;ctx.lineWidth=C.callout_width;ctx.stroke();
  }
  if(leader)line(ctx,[[a,at-r],[a,at-r+(style.callout_leader_bottom-at+r)*leader]],C.callout_color,C.callout_width);
  if(label){
    ctx.save();ctx.globalAlpha=label;
    const lx=a+(n===1000000?H.callout_million_shift:0);
    const lines=[`N = ${n.toLocaleString('en-US')}`,`${point.contacts.toLocaleString('en-US')} contacts`,`${point.planning_seconds.toFixed(n===1000?3:1)} s`];
    const labelTop=style.callout_top-(timeOnly?H.callout_line_gap:0);
    lines.forEach((value,i)=>text(ctx,value,lx,labelTop+i*H.callout_line_gap,H.callout_size,C.callout_color,'center',true));ctx.restore();
  }
}
export function drawHelixScaling(ctx:CanvasRenderingContext2D,thousand=0,large=0,timeOnly=false,speedupProgress=0){
  if(timeOnly){
    const style=cornellStyle;
    axes(ctx,style.time_frame,style.time_limits,style.time_ticks,true,style);
    series(ctx,'planning_seconds',style.time_frame,style.time_limits,style.time_color,'circle',style,cornellHelixScalingCases);
    timingSeries(ctx,cornellScpCases,style.contacts_color,'square');
    const [left,top]=style.time_frame,legendX=left+style.legend_inset,legendY=top-style.legend_top_gap-style.legend_gap;
    legend(ctx,'SCI',legendX,legendY,style.time_color,'circle');
    legend(ctx,`SCP (K=${cornellScpCases[0].intervals})`,legendX,legendY+style.legend_gap,style.contacts_color,'square');
    speedup(ctx,speedupProgress);
    ctx.save();ctx.translate(style.y_label_x,style.time_frame[1]+style.time_frame[3]/2);ctx.rotate(-Math.PI/2);
    text(ctx,'Computation time (s)',0,0,style.label_size,theme.FOREGROUND,'center');ctx.restore();
    callout(ctx,1000,thousand,true);callout(ctx,1000000,large,true);
    return;
  }
  axes(ctx,H.time_frame,H.time_limits,H.time_ticks);axes(ctx,H.count_frame,H.count_limits,H.count_ticks,true);
  series(ctx,'planning_seconds',H.time_frame,H.time_limits,H.time_color,'circle');
  series(ctx,'interacting_robots',H.count_frame,H.count_limits,H.interacting_color,'triangle');
  series(ctx,'contacts',H.count_frame,H.count_limits,H.contacts_color,'square');
  legend(ctx,'Computation time (s)',H.time_frame[0]+H.time_frame[2]-310,H.time_frame[1]+H.time_frame[3]-H.legend_inset,H.time_color,'circle');
  const a=H.count_frame[0]+H.legend_inset,b=H.count_frame[1]+H.legend_inset;
  legend(ctx,'Robots in contacts',a,b,H.interacting_color,'triangle');legend(ctx,'Contacts',a,b+H.legend_gap,H.contacts_color,'square');
  callout(ctx,1000,thousand);callout(ctx,1000000,large);
}
