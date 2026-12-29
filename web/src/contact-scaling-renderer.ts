import theme from '../generated/theme.json';
import {smooth} from './model';
import {scalingPlots,comparisonKeys,toleranceAttainment,attainmentSteps,type ScalingKey,type ScalingPoint} from './contact-scaling-model';
import type {FinaleFrame} from './finale-playback';
import scalingMath from '../generated/contact-scaling-labels.json';

const C=theme.CONTACT_SCALING;
type Box=number[];
type Labels=Record<string,CanvasImageSource>;
const titles:Record<ScalingKey,string>={dimension:'Spatial dimension',fleet:'Fleet size',tolerance:'Tolerance',discretization:'Discretization',contacts:'Contacts'};
function heading(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,size:number){
  ctx.font=`400 ${size}px "${theme.MONO_FONT}"`;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=theme.FOREGROUND;ctx.fillText(s,x,y);
}
function label(ctx:CanvasRenderingContext2D,images:Labels,id:string,x:number,y:number,size:number,align='center',rotation=0){
  const image=images[id],math=(scalingMath as Record<string,{widthEm:number;heightEm:number}>)[id];
  if(!image||!math)return;
  const w=math.widthEm*size,h=math.heightEm*size;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.drawImage(image,align==='left'?0:align==='right'?-w:-w/2,-h/2,w,h);ctx.restore();
}
function line(ctx:CanvasRenderingContext2D,p:number[][],color:string,width=C.line_width,dash:number[]=[]){
  ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
}
function marker(ctx:CanvasRenderingContext2D,x:number,y:number,color:string,square=false,capped=false){
  const r=capped?C.limit_marker_size:C.marker_radius;ctx.beginPath();
  if(capped){ctx.moveTo(x,y-r);ctx.lineTo(x-r,y+r);ctx.lineTo(x+r,y+r);ctx.closePath();}
  else if(square)ctx.rect(x-r,y-r,2*r,2*r);
  else ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle=capped?theme.PLOT.background:color;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=C.marker_width;ctx.stroke();
}
function chart(ctx:CanvasRenderingContext2D,key:ScalingKey,box:Box,images:Labels,compact=false,reveal=1,showSCP=true){
  if(key==='tolerance'){attainmentChart(ctx,box,images,compact,showSCP);return;}
  const p=scalingPlots[key],[left,top,w,h]=box,contact=key==='contacts';
  const sciColor=contact?theme.SAFE:C.sci_color;
  const transform=(v:number)=>p.log?Math.log10(v):v;
  const xs=p.points.map(row=>transform(row.x)),lo=Math.min(...xs),hi=Math.max(...xs);
  // Archived scaling summaries use their original axis direction.
  const x=(value:number)=>left+w*(.035+.93*(p.reverse?1-(transform(value)-lo)/(hi-lo):(transform(value)-lo)/(hi-lo)));
  const y=(value:number)=>top+h*(1-Math.log(value/C.time_limits[0])/Math.log(C.time_limits[1]/C.time_limits[0]));
  ctx.fillStyle=theme.PLOT.background;ctx.fillRect(left,top,w,h);
  ctx.strokeStyle=theme.PLOT.stroke;ctx.lineWidth=theme.PLOT.width;ctx.strokeRect(left,top,w,h);
  const size=compact?C.compact_label_size:C.label_size,tickSize=compact?C.compact_label_size:C.tick_size;
  // Like slide 8: inward ticks on all four edges, including logarithmic minors.
  // Data remain in archived milliseconds; the labels express the same times in seconds.
  for(let exponent=Math.floor(Math.log10(C.time_limits[0]));exponent<=Math.ceil(Math.log10(C.time_limits[1]));exponent++)for(let k=1;k<10;k++){
    const value=k*10**exponent;if(value<C.time_limits[0]||value>C.time_limits[1])continue;
    const at=y(value),length=theme.PLOT.tick_length*(k===1?1:.5);
    line(ctx,[[left,at],[left+length,at]],theme.PLOT.stroke,theme.PLOT.width);
    line(ctx,[[left+w,at],[left+w-length,at]],theme.PLOT.stroke,theme.PLOT.width);
    if(k===1&&(!compact||contact||C.compact_time_exponents.includes(exponent-3)))label(ctx,images,`power:${exponent-3}`,left-C.tick_gap,at,tickSize,'right');
  }
  const xTick=(value:number,length:number)=>{
    line(ctx,[[x(value),top],[x(value),top+length]],theme.PLOT.stroke,theme.PLOT.width);
    line(ctx,[[x(value),top+h],[x(value),top+h-length]],theme.PLOT.stroke,theme.PLOT.width);
  };
  for(const value of p.ticks){
    xTick(value,theme.PLOT.tick_length);
    label(ctx,images,`tick:${value}`,x(value),top+h+C.x_tick_gap,tickSize);
  }
  if(p.log)for(let exponent=Math.floor(lo);exponent<=Math.ceil(hi);exponent++)for(let k=1;k<10;k++){
    const value=k*10**exponent;
    if(transform(value)<lo||transform(value)>hi||p.ticks.includes(value))continue;
    xTick(value,theme.PLOT.tick_length/2);
  }
  // These are saved statistical summaries. The reveal is a graphical wipe,
  // not a solve, a physical clock, or a fitted trend through synthetic points.
  ctx.save();ctx.beginPath();ctx.rect(left,top,w*reveal,h);ctx.clip();
  function series(points:ScalingPoint[],color:string,sci:boolean){
    const bands=[['q025','q975',C.outer_band_opacity],['q25','q75',C.band_opacity]] as const;
    const groups:ScalingPoint[][]=[[]];
    for(const row of points){if(row.median_censored){if(groups.at(-1)!.length)groups.push([]);}else groups.at(-1)!.push(row);}
    for(const group of groups){
      if(!group.length)continue;
      if(group.length>1){
        for(const [low,high,opacity] of bands){
          const band=[...group.map(row=>[x(row.x),y(row[high])]),...group.toReversed().map(row=>[x(row.x),y(row[low])])];
          ctx.save();ctx.beginPath();band.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=color;ctx.globalAlpha*=opacity;ctx.fill();ctx.restore();
        }
        line(ctx,group.map(row=>[x(row.x),y(row.median)]),color,C.line_width,sci&&p.reference?C.reference_dash:[]);
      }else for(const [low,high,opacity] of bands){
        const row=group[0];ctx.save();ctx.globalAlpha*=opacity;line(ctx,[[x(row.x),y(row[low])],[x(row.x),y(row[high])]],color,2);ctx.restore();
      }
    }
    for(const row of points){
      if(row.median_censored){
        for(const [low,high,opacity] of bands){
          ctx.save();ctx.globalAlpha*=opacity;line(ctx,[[x(row.x),y(row[low])],[x(row.x),y(row[high])]],color,12);ctx.restore();
        }
      }
      // A repeated SCI reference has no per-K observations or measured markers.
      if(!(sci&&p.reference))marker(ctx,x(row.x),y(row.median),color,sci,row.median_censored);
    }
  }
  if(showSCP)series(p.scpPoints,C.scp_color,false);
  series(p.points,sciColor,true);
  if(key==='dimension'&&showSCP){
    const S=C.speedup;
    for(const sci of p.points){
      const scp=p.scpPoints.find(row=>row.x===sci.x)!;
      const a=x(sci.x),upper=y(scp.median)+S.endpoint_gap,lower=y(sci.median)-S.endpoint_gap;
      line(ctx,[[a,upper],[a,lower]],S.color,S.line_width);
      for(const [tip,direction] of [[upper,1],[lower,-1]]){
        ctx.beginPath();ctx.moveTo(a,tip);ctx.lineTo(a-S.head_width/2,tip+direction*S.head_length);ctx.lineTo(a+S.head_width/2,tip+direction*S.head_length);ctx.closePath();ctx.fillStyle=S.color;ctx.fill();
      }
      const id=`speedup:${sci.x}`,math=(scalingMath as Record<string,{widthEm:number;heightEm:number}>)[id];
      const last=sci.x===p.points.at(-1)!.x,align=last?'right':'left',labelX=a+(last?-1:1)*S.label_gap;
      const labelY=y((S.label_time_ms as Record<number,number>)[sci.x]);
      if(math){
        const width=math.widthEm*size,height=math.heightEm*size,pad=S.label_padding;
        ctx.save();ctx.globalAlpha*=S.label_background_opacity;ctx.fillStyle=theme.PLOT.background;
        ctx.fillRect(labelX-(last?width:0)-pad,labelY-height/2-pad,width+2*pad,height+2*pad);ctx.restore();
      }
      label(ctx,images,id,labelX,labelY,size,align);
    }
  }
  ctx.restore();
  heading(ctx,titles[key],left,top-(compact?C.compact_header_gap:C.header_gap),compact?C.compact_header_size:C.header_size);
  label(ctx,images,key,left+w/2,top+h+C.axis_gap,size);
  label(ctx,images,'time',left-(compact?C.compact_y_label_gap:C.y_label_gap),top+h/2,size,'center',-Math.PI/2);
  const [insetX,insetY]=C.legend_inset;
  for(const [index,id,color,square] of [[0,'sci',sciColor,true],[1,'scp',C.scp_color,false]] as [number,string,string,boolean][]){
    if(id==='scp'&&!showSCP)continue;
    const a=left+insetX+index*C.legend_spacing,b=top+insetY;
    line(ctx,[[a,b],[a+C.legend_swatch,b]],color,C.line_width,square&&p.reference?C.reference_dash:[]);
    if(!(square&&p.reference))marker(ctx,a+C.legend_swatch/2,b,color,square);
    label(ctx,images,id,a+C.legend_swatch+C.legend_key_gap,b,size,'left');
  }
}
function attainmentChart(ctx:CanvasRenderingContext2D,box:Box,images:Labels,compact:boolean,showSCP:boolean){
  const A=C.attainment,[left,top,w,h]=box,[minimum,budget]=A.time_limits_s;
  const x=(seconds:number)=>left+w*Math.log(seconds/minimum)/Math.log(budget/minimum);
  const y=(fraction:number)=>top+h*(1-fraction/A.fraction_max);
  const size=compact?C.compact_label_size:C.label_size,tickSize=compact?C.compact_label_size:C.tick_size;
  ctx.fillStyle=theme.PLOT.background;ctx.fillRect(left,top,w,h);
  ctx.strokeStyle=theme.PLOT.stroke;ctx.lineWidth=theme.PLOT.width;ctx.strokeRect(left,top,w,h);
  for(const percent of compact?A.compact_percent_ticks:A.percent_ticks){
    const at=y(percent/100);
    line(ctx,[[left,at],[left+theme.PLOT.tick_length,at]],theme.PLOT.stroke,theme.PLOT.width);
    line(ctx,[[left+w,at],[left+w-theme.PLOT.tick_length,at]],theme.PLOT.stroke,theme.PLOT.width);
    label(ctx,images,`tick:${percent}`,left-C.tick_gap,at,tickSize,'right');
  }
  const exponents=compact?A.compact_time_exponents:A.time_exponents;
  for(let exponent=Math.floor(Math.log10(minimum));exponent<=Math.floor(Math.log10(budget));exponent++)for(let k=1;k<10;k++){
    const value=k*10**exponent;if(value<minimum||value>budget)continue;
    const at=x(value),length=theme.PLOT.tick_length*(k===1?1:.5);
    line(ctx,[[at,top],[at,top+length]],theme.PLOT.stroke,theme.PLOT.width);
    line(ctx,[[at,top+h],[at,top+h-length]],theme.PLOT.stroke,theme.PLOT.width);
    if(k===1&&exponents.includes(exponent))label(ctx,images,`power:${exponent}`,at,top+h+C.x_tick_gap,tickSize);
  }
  label(ctx,images,`tick:${budget}`,left+w,top+h+C.x_tick_gap,tickSize);
  ctx.save();ctx.beginPath();ctx.rect(left,top,w,h);ctx.clip();
  // Right-continuous empirical steps: only successful archived runs add mass.
  // A budget cutoff is not a solve and never lifts a plateau to 100%.
  toleranceAttainment.settings.forEach((setting,index)=>{
    for(const series of setting.series){
      if(series.method==='scp'&&!showSCP)continue;
      line(ctx,attainmentSteps(series.points).map(([seconds,fraction])=>[x(seconds),y(fraction)]),series.method==='sci'?C.sci_color:C.scp_color,C.line_width,A.dashes[index]);
    }
  });
  ctx.restore();
  const headingY=top-(compact?C.compact_header_gap:C.header_gap);
  heading(ctx,titles.tolerance,left,headingY,compact?C.compact_header_size:C.header_size);
  label(ctx,images,'budget',left+w/2,top+h+C.axis_gap,size);
  label(ctx,images,'attainment',left-(compact?C.compact_y_label_gap:C.y_label_gap),top+h/2,size,'center',-Math.PI/2);
  const [legendX,legendY]=compact?A.compact_legend_inset:A.legend_inset;
  const methodX=left+legendX,methodY=top+legendY;
  const rowGap=compact?A.compact_legend_row_gap:A.legend_row_gap;
  let row=0;
  for(const [id,color] of [['sci',C.sci_color],['scp',C.scp_color]]){
    if(id==='scp'&&!showSCP)continue;
    const a=methodX,b=methodY+row++*rowGap;
    line(ctx,[[a,b],[a+C.legend_swatch,b]],color);
    label(ctx,images,id,a+C.legend_swatch+C.legend_key_gap,b,size,'left');
  }
  toleranceAttainment.settings.map((setting,index)=>({setting,index})).toReversed().forEach(({setting,index})=>{
    const a=methodX,b=methodY+row++*rowGap;
    line(ctx,[[a,b],[a+A.target_swatch,b]],theme.FOREGROUND,C.line_width,A.dashes[index]);
    label(ctx,images,`target:${setting.relative_percent}`,a+A.target_swatch+A.target_key_gap,b,size,'left');
  });
}
function comparison(ctx:CanvasRenderingContext2D,stage:number,images:Labels,reveal=1){
  const first=stage<2?0:2;
  chart(ctx,comparisonKeys[first],C.large_plots[0],images);
  if(stage%2===1){
    ctx.save();ctx.globalAlpha*=reveal;
    chart(ctx,comparisonKeys[first+1],C.large_plots[1],images);
    ctx.restore();
  }
}
function overview(ctx:CanvasRenderingContext2D,reveal:number,images:Labels){
  comparisonKeys.forEach((id,i)=>chart(ctx,id,C.small_plots[i],images,true,1,false));
  if(reveal>0){
    ctx.save();ctx.globalAlpha*=reveal;
    chart(ctx,'contacts',C.contact_plot,images,true,1,false);
    ctx.restore();
  }
}
export function drawContactScaling(ctx:CanvasRenderingContext2D,f:FinaleFrame,images:Labels={}){
  if(f.stage===5){overview(ctx,f.eased,images);return;}
  if(f.stage<4&&f.stage%2===1){comparison(ctx,f.stage,images,f.eased);return;}
  if(f.stage===0){comparison(ctx,0,images);return;}
  if(f.progress>=1){if(f.stage===2)comparison(ctx,2,images);else overview(ctx,0,images);return;}
  const split=C.transition_split;
  if(f.progress<split){ctx.save();ctx.globalAlpha=1-smooth(f.progress/split);comparison(ctx,f.stage-1,images);ctx.restore();}
  else{
    const u=smooth((f.progress-split)/(1-split));ctx.save();ctx.globalAlpha=u;
    if(f.stage===2)comparison(ctx,2,images);else overview(ctx,0,images);
    ctx.restore();
  }
}
