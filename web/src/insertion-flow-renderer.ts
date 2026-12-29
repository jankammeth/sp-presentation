import theme from '../generated/theme.json';
import {drawInsertionScene} from './sci-renderer';
import type {InsertionFlowFrame} from './insertion-flow-playback';
import {smooth} from './model';
const I=theme.CONTACT_INSERTION,S=theme.SCI_CHAPTER,F=theme.SCENE_FRAME;
type Anchor={x:number;y:number;opacity:number};
function systemLayout(f:InsertionFlowFrame){
  const rows=Math.max(1,f.count-(f.view.pending?1-smooth(f.phaseProgress/I.system_growth_share):0));
  const bottom=I.system_top+rows*I.row_height;
  return {bottom,middle:(I.system_top+bottom)/2,solveY:bottom+I.loop_solve_gap};
}
function pendingOpacity(f:InsertionFlowFrame){
  return smooth(f.count>1?(f.phaseProgress-I.system_growth_share)/(1-I.system_growth_share):f.phaseProgress);
}
export function insertionFlowAnnotations(f:InsertionFlowFrame):Record<string,Anchor>{
  const a:Record<string,Anchor>={},put=(key:string,x:number,y:number,opacity=1)=>{a[key]={x,y,opacity};};
  put('empty',...I.empty_math as [number,number],f.count?0:1);
  const {middle}=systemLayout(f);
  put('systemLhs',I.system_lhs_x,middle,f.count?1:0);put('zero',I.system_zero_x,middle,f.count?1:0);
  ['first','second','third'].forEach((key,i)=>put(key,I.row_x,I.system_top+(i+.5)*I.row_height,i>=f.count?0:f.view.pending&&i===f.count-1?pendingOpacity(f):1));
  return a;
}
function mono(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,color=theme.MUTED,align:CanvasTextAlign='center'){
  ctx.font=`400 ${F.label_size}px "${theme.MONO_FONT}"`;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y);
}
function line(ctx:CanvasRenderingContext2D,points:number[][],color=theme.MUTED){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=I.line_width;ctx.stroke();}
function arrow(ctx:CanvasRenderingContext2D,points:number[][],color=theme.MUTED){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  const [a,b]=points.slice(-2),angle=Math.atan2(b[1]-a[1],b[0]-a[0]),h=I.arrow_head;
  ctx.moveTo(b[0]-h*Math.cos(angle-.45),b[1]-h*Math.sin(angle-.45));ctx.lineTo(...b as [number,number]);ctx.lineTo(b[0]-h*Math.cos(angle+.45),b[1]-h*Math.sin(angle+.45));
  ctx.strokeStyle=color;ctx.lineWidth=I.loop_width;ctx.stroke();
}
export function drawInsertionFlow(ctx:CanvasRenderingContext2D,f:InsertionFlowFrame){
  ctx.clearRect(0,0,1600,900);ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,1600,900);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';drawInsertionScene(ctx,f.legacy,f.view,f.violation,f.checkedThrough,f.transition);ctx.restore();
  const box=S.flight_frame;
  const left=box[0]+F.label_inset,right=box[0]+box[2]-F.label_inset;
  // Match the center of the CSS scene labels' 1.3 line-height.
  const textGap=F.label_inset+F.label_size*1.3/2;
  const top=box[1]+textGap;
  mono(ctx,'Sequential Contact Insertion (SCI)',left,top,theme.MUTED,'left');
  mono(ctx,f.status,right,top,f.accepted?theme.SAFE:f.status==='× Colliding'?theme.DANGER:theme.MUTED,'right');
  const {bottom,solveY}=systemLayout(f);
  if(f.count){
    const y0=I.system_top,y1=bottom,x0=I.system_left,x1=I.system_right,t=I.bracket_tick;
    line(ctx,[[x0+t,y0],[x0,y0],[x0,y1],[x0+t,y1]],theme.FOREGROUND);
    line(ctx,[[x1-t,y0],[x1,y0],[x1,y1],[x1-t,y1]],theme.FOREGROUND);
    if(f.view.pending){
      const y=I.system_top+(f.count-.5)*I.row_height;
      ctx.save();ctx.globalAlpha=pendingOpacity(f);ctx.strokeStyle=I.reaction_color;ctx.lineWidth=I.line_width;ctx.setLineDash(I.pending_dash);
      ctx.strokeRect(I.row_x-I.pending_width/2,y-I.pending_height/2,I.pending_width,I.pending_height);ctx.restore();
    }else if(f.phase==='solve'){
      // All rows participate in each root solve, including earlier contacts.
      ctx.save();ctx.globalAlpha=.7*(1-f.legacy.eased)+.25;ctx.fillStyle=I.new_row_wash;
      ctx.fillRect(x0+t,y0+5,x1-x0-2*t,y1-y0-10);ctx.restore();
    }
  }
  const check=I.loop_check,insert=I.loop_insert,gap=I.loop_label_gap;
  const active=(phase:string)=>f.phase===phase?(f.accepted?theme.SAFE:I.reaction_color):theme.MUTED;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  mono(ctx,f.accepted?'✓ Clear':'Check',...check as [number,number],active('check'));
  mono(ctx,'Insert',...insert as [number,number],active('insert'));
  mono(ctx,'Solve',I.row_x,solveY,active('solve'));
  arrow(ctx,[[check[0],check[1]+gap],[insert[0],insert[1]-gap]]);
  arrow(ctx,[[insert[0],insert[1]+gap],[I.row_x,I.system_top-I.loop_system_gap]]);
  arrow(ctx,[[I.row_x,bottom+I.loop_system_gap],[I.row_x,solveY-gap]]);
  // The growing system sits inside the cycle; Solve follows its lower edge.
  const x=I.loop_return_x,r=I.loop_return_radius,end=check[0]+I.loop_label_inset;
  ctx.beginPath();ctx.moveTo(I.row_x+I.loop_label_inset,solveY);ctx.lineTo(x-r,solveY);
  ctx.quadraticCurveTo(x,solveY,x,solveY-r);ctx.lineTo(x,check[1]+r);
  ctx.quadraticCurveTo(x,check[1],x-r,check[1]);ctx.lineTo(end,check[1]);
  ctx.strokeStyle=f.accepted?theme.RULE:theme.MUTED;ctx.lineWidth=I.loop_width;ctx.stroke();
  arrow(ctx,[[end+I.arrow_head,check[1]],[end,check[1]]],f.accepted?theme.RULE:theme.MUTED);
  if(f.named)mono(ctx,'Sequential Contact Insertion',...I.name as [number,number]);
  ctx.restore();
}
