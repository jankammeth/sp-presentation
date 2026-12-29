/** Physical trajectories are independent of the renderer and presenter clock. */
import archive from '../../assets/data/encounter.json';
import {position, encounterTiming, type Robot, type Scene} from '../vendor/website-math';
export {position};
export type Vec = [number,number,number];
export const scene:Scene = archive as Scene;
export const timing = encounterTiming(scene);
export const contactTime = scene.contacts[0].time;
export const clamp = (x:number) => Math.min(1,Math.max(0,x));
export const smooth = (x:number) => { const t=clamp(x); return t*t*t*(t*(t*6-15)+10); };
export const mix = (a:number,b:number,u:number) => a+(b-a)*u;
export const add = (a:Vec,b:Vec):Vec => a.map((v,i)=>v+b[i]) as Vec;
export const sub = (a:Vec,b:Vec):Vec => a.map((v,i)=>v-b[i]) as Vec;
export const relative = (t:number):Vec => sub(position(scene.robots[0],t),position(scene.robots[1],t));
export const distance = (t:number) => Math.hypot(...relative(t));
export const relativeRobot:Robot = {
  knots:[...scene.robots[0].knots],
  coefficients:scene.robots[0].coefficients.map((piece,i)=>piece.map((v,j)=>sub(v,scene.robots[1].coefficients[i][j]))),
};

/** Exact cubic-to-Bezier conversion, including a partial segment at a cursor. */
export function bezierSegments(robot:Robot, endTime=scene.duration):Vec[][] {
  const result:Vec[][]=[];
  for(let i=0;i<robot.coefficients.length;i++) {
    const start=robot.knots[i], end=Math.min(robot.knots[i+1],endTime), h=end-start;
    if(h<=0)break;
    const c=robot.coefficients[i], p0=c[0];
    const p1=p0.map((v,k)=>v+c[1][k]*h/3) as Vec;
    const p3=position(robot,end);
    const p2=p3.map((v,k)=>v-(c[1][k]+2*c[2][k]*h+3*c[3][k]*h*h)*h/3) as Vec;
    result.push([p0,p1,p2,p3]);
  }
  return result;
}

export type View = {
  kind:'physical'|'relative'|'translation'; time:number; free:boolean;
  plot:number; vector:number; constraint:number; shift:number; path:number; disk:number;
};
export type Frame = {layers:{view:View; opacity:number}[]; problem:number; separation:number; coordinates:number; constraint:number; contact:number; time:number};
const physical = (time:number, free=false, plot=0, vector=0, constraint=1):View =>
  ({kind:'physical',time,free,plot,vector,constraint,shift:0,path:0,disk:0});
const rel = (time:number,path=1,disk=1):View =>
  ({kind:'relative',time,free:false,plot:0,vector:1,constraint:1,shift:1,path,disk});

export const cues = [
  {id:'start', seconds:0, note:'Two independent minimum-acceleration trajectories, with prescribed endpoints and zero endpoint velocities.'},
  {id:'collision', seconds:timing.events[0]/scene.duration*timing.flightSeconds, note:'Play the unconstrained encounter and hold at its closest approach.'},
  {id:'separation', seconds:.65, note:'Add the minimum-separation constraint. The two safety discs each have radius R/2.'},
  {id:'planned-start', seconds:.7, note:'Switch to the archived planned solution and reset time. This is a dissolve between two solutions, not a feasible trajectory morph.'},
  {id:'contact', seconds:contactTime/scene.duration*timing.flightSeconds, note:'Play to the exact archived contact time and hold.'},
  {id:'relative-vector', seconds:.7, note:'The dashed vector points from robot 2 to robot 1: r = x1 - x2.'},
  {id:'distance-start', seconds:.8, note:'Reset the same planned encounter and add the distance plot.'},
  {id:'distance-contact', seconds:contactTime/scene.duration*timing.flightSeconds, note:'The distance curve and its cursor use exactly the same physical time as the robots. Hold at contact.'},
  {id:'translate-vector', seconds:2.2, note:'Translate the connecting vector to the origin without changing its length or direction. Physical time remains fixed.'},
  {id:'relative-path', seconds:2.3, note:'Reveal the complete relative trajectory and the exclusion disk of radius R. This archived example is planar; no general planarity theorem is asserted here.'},
  {id:'relative-start', seconds:.7, note:'Reset physical time to replay the same motion in relative coordinates.'},
  {id:'relative-contact', seconds:contactTime/scene.duration*timing.flightSeconds, note:'The relative trajectory touches the circle exactly at the original contact time.'},
  {id:'relative-finish', seconds:(scene.duration-contactTime)/scene.duration*timing.flightSeconds, note:'Complete the relative trajectory. The constraint is the same minimum separation expressed about the origin.'},
];

export function frameAt(step:number, progress=1):Frame {
  const u=clamp(progress), e=smooth(u);
  let view=physical(0,true,0,0,0), layers:Frame['layers']|undefined;
  let problem=1, separation=0, coordinates=0, constraint=step>=2?1:0;
  if(step===1)view=physical(timing.events[0]*u,true,0,0,0);
  if(step===2){view=physical(timing.events[0],true,0,0,e);constraint=e;}
  if(step===3)layers=[{view:physical(timing.events[0],true),opacity:1-e},{view:physical(0),opacity:e}];
  if(step===4)view=physical(contactTime*u);
  if(step===5){view=physical(contactTime,false,0,e);problem=1-e;separation=e;}
  if(step>=6){problem=0;separation=1;}
  if(step===6)layers=[{view:physical(contactTime,false,e,1),opacity:1-e},{view:physical(0,false,e,1),opacity:e}];
  if(step===7)view=physical(contactTime*u,false,1,1);
  if(step===8){
    view={...physical(contactTime,false,1,1),kind:'translation',shift:e};
    separation=1-e;coordinates=e;
  }
  if(step>=9){separation=0;coordinates=1;}
  if(step===9)view=rel(contactTime,e,e);
  if(step===10)layers=[{view:rel(contactTime),opacity:1-e},{view:rel(0),opacity:e}];
  if(step===11)view=rel(contactTime*u);
  if(step>=12)view=rel(mix(contactTime,scene.duration,u));
  layers??=[{view,opacity:1}];
  const active=layers[layers.length-1].view;
  const time=layers.length>1 ? mix(layers[0].view.time,active.time,e) : active.time;
  const contact=Math.abs(active.time-contactTime)<1e-7&&!active.free?1:0;
  return {layers,problem,separation,coordinates,constraint,contact,time};
}

/** Navigation semantics: finish a running segment before accepting another step. */
export function forwardAction(step:number, playing:boolean) {
  if(playing)return {step,action:'finish' as const};
  return {step:Math.min(cues.length-1,step+1),action:step<cues.length-1?'advance' as const:'hold' as const};
}
