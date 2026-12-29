/** Archived physical states. No renderer, presentation morph or numerical solver. */
import arcArchive from '../../assets/sci-chapter/arc.json';
import insertionArchive from '../../assets/sci-chapter/insertion.json';
import {position,type Robot} from '../vendor/website-math';
import {bezierSegments,type Vec} from './model';
export {position,bezierSegments};
export type {Robot,Vec};
export type Contact={pair:number[];time:number;mass?:number};
export type InsertionState={robots:Robot[];contacts:Contact[];minimum:Contact&{distance:number}};
export const insertion=insertionArchive as {duration:number;separation:number;frames:InsertionState[];initializationEvents:Contact[]};
export const arc=arcArchive as unknown as {duration:number;radius:number;reference:Record<string,number[][]>;settings:{key:string;tolerance:number;robots:Robot[];contacts:Contact[];checks:{minimum:{distance:number;time:number}}}[]};
export const couplingState=insertion.frames[2];
export const relativeRobot=(robots:Robot[]):Robot=>({knots:robots[0].knots,
  coefficients:robots[0].coefficients.map((part,i)=>part.map((v,j)=>v.map((x,k)=>x-robots[1].coefficients[i][j][k]) as Vec))});
export const arcCurves=arc.settings.map(s=>relativeRobot(s.robots));
export function separation(state:InsertionState,t:number){
  const positions=state.robots.map(robot=>position(robot,t));let distance=Infinity,pair=[0,1];
  for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++){
    const d=Math.hypot(...positions[i].map((v,k)=>v-positions[j][k]));if(d<distance){distance=d;pair=[i,j];}
  }
  return {distance,pair};
}
export const clearance=(setting:number,t:number)=>Math.hypot(...position(arcCurves[setting],t))-arc.radius;
export const accumulated=(setting:number,t:number)=>arc.settings[setting].contacts.reduce((sum,c)=>sum+(c.time<=t?c.mass!:0),0);
/** Full physical times, including extrema and contact times, so plot samples cannot hide them. */
export function distanceTimes(state:InsertionState,samples=480){
  return [...new Set([...Array.from({length:samples+1},(_,i)=>insertion.duration*i/samples),state.minimum.time,...state.contacts.map(c=>c.time)])].sort((a,b)=>a-b);
}
export function initialTime(progress:number){
  const events=insertion.initializationEvents,hold=.10,travel=1-hold*events.length;
  let previousTime=0,previousProgress=0;
  for(const event of events){
    const arrival=previousProgress+(event.time-previousTime)/insertion.duration*travel;
    if(progress<arrival)return previousTime+(progress-previousProgress)/travel*insertion.duration;
    if(progress<arrival+hold)return event.time;
    previousTime=event.time;previousProgress=arrival+hold;
  }
  return Math.max(0,Math.min(insertion.duration,previousTime+(progress-previousProgress)/travel*insertion.duration));
}
export const contactKey=(c:Contact)=>c.pair.join('-');
export const insertionPairs: number[][]=[];
for(const state of insertion.frames)for(const c of state.contacts)if(!insertionPairs.some(p=>p.join('-')===contactKey(c)))insertionPairs.push(c.pair);
