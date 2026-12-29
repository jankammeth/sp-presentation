import theme from '../generated/theme.json';
import {WebsiteDrawing} from '../vendor/website-drawing';
import {insertion,type CornellFleetFrame} from './cornell-fleet-model';
import {drawInsertionScene,flightCamera} from './sci-renderer';
import {sciFrame} from './sci-playback';
import {drawMatchingCallout,matchingAnnotations} from './matching-renderer';
const C=theme.CORNELL_FLEET,S=theme.SCI_CHAPTER,F=theme.SCENE_FRAME,colors=theme.ROBOT_COLORS;
const sceneFrame=[...S.flight_frame];sceneFrame[3]+=C.scene_bottom_extension;
const labelInset=F.label_inset+F.label_size*.65,headingY=sceneFrame[1]+labelInset;
type Point={x:number;y:number};
function mono(c:CanvasRenderingContext2D,s:string,x:number,y:number,color=theme.MUTED,align:CanvasTextAlign='left'){
  c.font=`400 ${F.label_size}px "${theme.MONO_FONT}"`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
}
function number(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string){
  c.font=`300 ${C.number_size}px "${theme.SANS_FONT}"`;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);
}
function line(c:CanvasRenderingContext2D,a:Point,b:Point,color:string,width:number,opacity=1,dash:number[]=[]){
  c.save();c.globalAlpha=opacity;c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.restore();
}
/** Keep the original SP camera while giving the frame captions more room. */
export function cornellFleetCamera(c:CanvasRenderingContext2D){return flightCamera(c,S.flight_frame);}
export function cornellFleetAnnotations(visible:boolean){
  const [dx,dy]=C.matching_offset;
  return Object.fromEntries(Object.entries(matchingAnnotations(visible)).map(([key,p])=>[key,{...p,x:p.x+dx,y:p.y+dy}]));
}
function scene(c:CanvasRenderingContext2D,f:CornellFleetFrame){
  const progress=f.transition?.amount??1,legacy=sciFrame('insertion',0,progress);
  legacy.eased=progress;
  const view={index:f.index,state:f.state,time:f.time,matching:f.phase==='solve',pending:!!f.pending,
    previous:f.oldIndex===null?null:insertion.frames[f.oldIndex],reveal:1,checked:f.collisionFree};
  drawInsertionScene(c,legacy,view,f.violation,undefined,f.transition,{
    reactionColor:C.contact_color,traceColor:C.separation_color,spatialContacts:f.sceneContacts,plotContacts:f.contacts,
    sceneFrame,
  });
  const [x,y,w,h]=sceneFrame,bottom=y+h-labelInset;
  mono(c,f.algorithm?'Sequential Contact Insertion (SCI)':'Fleet trajectories',x+F.label_inset,headingY);
  mono(c,f.status,x+F.label_inset,bottom,f.collisionFree?theme.SAFE:theme.DANGER);
  mono(c,`${f.contactCount} contact${f.contactCount===1?'':'s'}`,x+w-F.label_inset,bottom,theme.MUTED,'right');
}
function graph(c:CanvasRenderingContext2D,f:CornellFleetFrame){
  mono(c,'Coupled interactions',C.graph_heading_x,headingY);
  const point=(i:number)=>({x:C.nodes[i][0],y:C.nodes[i][1]});
  for(const event of f.contacts){
    const active=f.phase==='solve'||event.pair.every(i=>f.activePair.includes(i));
    line(c,point(event.pair[0]),point(event.pair[1]),active?C.contact_color:C.graph_edge_color,active?C.active_width:C.graph_edge_width);
  }
  if(f.pending)line(c,point(f.pending.pair[0]),point(f.pending.pair[1]),C.contact_color,C.active_width,1,C.pending_dash);
  C.nodes.forEach(([x,y],i)=>{
    c.beginPath();c.arc(x,y,C.node_radius,0,2*Math.PI);c.fillStyle=theme.BACKGROUND;c.fill();
    if(f.activePair.includes(i)||f.pending?.pair.includes(i)){c.strokeStyle=C.contact_color;c.lineWidth=C.contact_width;c.stroke();}
    const d=new WebsiteDrawing(c);d.width=0;d.height=0;d.frameOffset=[x,y];d.center=[0,0,0];d.azimuth=0;d.elevation=C.camera_elevation;d.scale=C.node_scale;
    d.drone([0,0,0],0,colors[i],1,0);number(c,String(i+1),x,y-C.node_label_gap,colors[i]);
  });
}
export function drawCornellFleet(c:CanvasRenderingContext2D,f:CornellFleetFrame){
  c.clearRect(0,0,1600,900);c.fillStyle=theme.BACKGROUND;c.fillRect(0,0,1600,900);
  c.save();c.lineCap='round';c.lineJoin='round';scene(c,f);graph(c,f);
  if(f.boxesVisible){c.translate(...C.matching_offset as [number,number]);drawMatchingCallout(c);}
  c.restore();
}
