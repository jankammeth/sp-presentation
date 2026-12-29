/** Exact translated two-robot teaching motion, independent of rendering.
 * Same relative curve as the following slide. Provenance: assets/barycentric/.
 */
import archive from '../../assets/barycentric/encounter.json';
import {position,type Robot} from '../vendor/website-math';
import {sub,type Vec} from './model';
export const barycentricScene=archive;
export const duration=archive.duration;
export const count=archive.robots.length;
export const centered=archive.centered as Robot[];
export const combined=archive.robots as Robot[];
export const barycenterRobot=archive.barycenter as Robot;
export const barycenter=(t:number):Vec=>position(barycenterRobot,t);
export const relative=(t:number):Vec=>sub(position(centered[0],t),position(centered[1],t));
export const relativeRobot:Robot={knots:centered[0].knots,
  coefficients:centered[0].coefficients.map((piece,i)=>piece.map((c,j)=>sub(c,centered[1].coefficients[i][j])))};
export function acceleration(robot:Robot,t:number):Vec{
  const index=t>=duration?robot.coefficients.length-1:Math.max(0,robot.knots.findIndex(k=>k>t)-1);
  const h=t-robot.knots[index],c=robot.coefficients[index];
  return c[2].map((v,k)=>2*v+6*h*c[3][k]) as Vec;
}
export {position};
