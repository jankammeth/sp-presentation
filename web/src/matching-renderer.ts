import theme from '../generated/theme.json';
const M=theme.MATCHING_SYSTEM;
type Anchor={x:number;y:number;opacity:number;align:'left'|'center'};
export function matchingAnnotations(reduction=false):Record<string,Anchor>{
  return Object.fromEntries(Object.entries({
    optimization:M.optimization_math,optimizationLabel:M.optimization_label,
    root:M.root_math,rootLabel:M.root_label,
  }).map(([key,[x,y]])=>[key,{x,y,opacity:reduction?1:0,align:key==='optimization'||key==='root'?'center':'left'}]));
}
export function drawMatchingCallout(ctx:CanvasRenderingContext2D){
  const [x,y,endX,endY]=M.reduction_arrow,head=M.arrow_head;
  const tint=(color:string,amount:string)=>{
    const weight=parseFloat(amount)/100;
    return `rgb(${[1,3,5].map(i=>Math.round(parseInt(theme.BACKGROUND.slice(i,i+2),16)*(1-weight)+parseInt(color.slice(i,i+2),16)*weight)).join(',')})`;
  };
  ctx.save();
  M.panels.forEach(([left,top,w,h],i)=>{
    const color=i===0?theme.ROBOT_COLORS[0]:M.variable_color,edge=M.panel_edge_width;
    ctx.fillStyle=tint(color,theme.PIPELINE.panel_tint);ctx.fillRect(left,top,w,h);
    ctx.strokeStyle=tint(color,theme.PIPELINE.panel_edge_tint);ctx.lineWidth=edge;
    ctx.strokeRect(left+edge/2,top+edge/2,w-edge,h-edge);
  });
  ctx.strokeStyle=theme.MUTED;ctx.lineWidth=M.reduction_width;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);
  ctx.moveTo(endX-head/2,endY-head);ctx.lineTo(endX,endY);ctx.lineTo(endX+head/2,endY-head);ctx.stroke();ctx.restore();
}
