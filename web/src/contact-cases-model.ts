/** Fixed teaching encounters from the checked catalog snapshot. No new solve.
 * Lift each saved relative curve to x1=r/2, x2=-r/2. A rigid display rotation
 * preserves every distance, contact time and junction condition.
 */
import {examples,jet,support,rotate,controls,type Point,type Part} from './catalogue-model';
export const contactCases=['P','A'].map(family=>{
  const example=examples[family],active=support(example);
  const time=family==='P'?active.atoms[0]:(active.arcs[0][0]+active.arcs[0][1])/2;
  const r=jet(example,time),rotation=-Math.atan2(r[1],r[0]);
  return {family,example,active,time,rotation};
});
export type ContactCase=typeof contactCases[number];
export function robotJet(row:ContactCase,time:number,robot:number,order=0):Point{
  const r=rotate(jet(row.example,time,order),row.rotation),sign=robot===0?.5:-.5;
  return [sign*r[0],sign*r[1]];
}
export function robotControls(row:ContactCase,part:Part,robot:number):Point[]{
  const sign=robot===0?.5:-.5;
  return controls(row.example,part).map(q=>{const p=rotate(q,row.rotation);return [sign*p[0],sign*p[1]];});
}
export function caseDistance(row:ContactCase,time:number){
  const a=robotJet(row,time,0),b=robotJet(row,time,1);
  return Math.hypot(a[0]-b[0],a[1]-b[1]);
}
