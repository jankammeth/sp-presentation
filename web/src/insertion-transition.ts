/** Display-only pulling transition, following the website's motion-insertion.ts.
 * This is neither an InsertionState nor a root-solver iterate. The archive and
 * physical playback remain separate; only the two endpoints are saved states.
 */
import {insertion,position,contactKey,distanceTimes,type Robot,type Vec,type InsertionState} from './sci-model';
import {clamp,mix} from './model';
const blend=(a:Vec,b:Vec,u:number)=>a.map((v,k)=>mix(v,b[k],u)) as Vec;

/** Exact cubic restriction on a common knot interval, converted to Bezier. */
function interval(robot:Robot,a:number,b:number):Vec[]{
  const i=robot.coefficients.findIndex((_,i)=>robot.knots[i+1]>(a+b)/2);
  const c=robot.coefficients[i],offset=a-robot.knots[i],h=b-a;
  const velocity=(t:number)=>c[1].map((v,k)=>v+2*c[2][k]*t+3*c[3][k]*t*t) as Vec;
  const start=position(robot,a),end=position(robot,b),va=velocity(offset),vb=velocity(offset+h);
  return [start,start.map((v,k)=>v+h*va[k]/3) as Vec,end.map((v,k)=>v-h*vb[k]/3) as Vec,end];
}
/** Bind the existing SP transition to a separate archived teaching run. */
export function createInsertionTransition(frames:InsertionState[]){
const transitions=frames.slice(1).map((after,index)=>{
  const before=frames[index];
  const curves=before.robots.map((robot,i)=>{
    const next=after.robots[i],knots=[...new Set([...robot.knots,...next.knots])].sort((a,b)=>a-b);
    return knots.slice(0,-1).map((a,j)=>({start:a,end:knots[j+1],before:interval(robot,a,knots[j+1]),after:interval(next,a,knots[j+1])}));
  });
  const times=[...new Set([...distanceTimes(before),...distanceTimes(after)])].sort((a,b)=>a-b);
  return {before,after,curves,times};
});

return function transition(index:number,progress:number){
  const {before,after,curves,times}=transitions[index-1],p=clamp(progress),amount=p*p*(3-2*p);
  const at=(robot:number,time:number)=>blend(position(before.robots[robot],time),position(after.robots[robot],time),amount);
  const distance=(time:number)=>{
    const points=before.robots.map((_,i)=>at(i,time));
    return Math.min(...points.flatMap((a,i)=>points.slice(i+1).map(b=>Math.hypot(...a.map((v,k)=>v-b[k])))));
  };
  const contacts=after.contacts.map(contact=>{
    const old=before.contacts.find(c=>contactKey(c)===contactKey(contact));
    const time=mix(old?.time??before.minimum.time,contact.time,amount);
    return {pair:contact.pair,time,points:contact.pair.map(i=>at(i,time)),added:!old};
  });
  const plotTimes=[...new Set([...times,...contacts.map(c=>c.time)])].sort((a,b)=>a-b);
  return {amount,at,distance,contacts,
    curves:curves.map(parts=>parts.map(part=>({start:part.start,end:part.end,points:part.before.map((v,i)=>blend(v,part.after[i],amount))}))),
    plot:plotTimes.map(time=>({time,distance:distance(time)}))};
};
}
export const insertionTransition=createInsertionTransition(insertion.frames);
export type InsertionTransition=ReturnType<typeof insertionTransition>;
