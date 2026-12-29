/** A separate, explicitly imported teaching example; no rendering or solver. */
import archive from '../../assets/relative-example/encounter.json';
import {position,type Robot} from '../vendor/website-math';
import {sub,type Vec,bezierSegments} from './model';
export const relativeScene={...archive,robots:archive.robots as Robot[]};
export const planeBasis=archive.plane_basis as Vec[];
export const planePoint=(u:number,v:number):Vec=>planeBasis[0].map((x,i)=>u*x+v*planeBasis[1][i]) as Vec;
const [a,b]=planeBasis;
export const planeNormal:Vec=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const relative=(time:number):Vec=>sub(position(archive.robots[0] as Robot,time),position(archive.robots[1] as Robot,time));
export const relativeRobot:Robot={knots:archive.robots[0].knots,
  coefficients:archive.robots[0].coefficients.map((piece,i)=>piece.map((c,j)=>sub(c as Vec,archive.robots[1].coefficients[i][j] as Vec)))};
export const contactTime=archive.contacts[0].time;
export const relativeBezier=(time=archive.duration)=>bezierSegments(relativeRobot,time);

/** Exact radius-R/2 safety spheres with the semester deck's fixed world axes.
 * These are the same archived centers as the drones, including during the
 * frozen coordinate translation. Facing points meet iff ||r|| = R.
 */
export function physicalSafetyEnvelope(robot:number,time:number,shift=0){
  const anchor=position(relativeScene.robots[1],time);
  const center=position(relativeScene.robots[robot],time).map((x,i)=>x-shift*anchor[i]) as Vec;
  const r=relative(time),length=Math.hypot(...r),radius=relativeScene.separation/2;
  const inward=r.map(x=>(robot===0?-1:1)*x/length) as Vec;
  return {center,radius,
    facing:center.map((x,i)=>x+radius*inward[i]) as Vec,
    axes:[[radius,0,0],[0,radius,0],[0,0,radius]] as Vec[]};
}
export {position};
