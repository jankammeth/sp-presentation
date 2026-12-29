/** Recomputed and audited teaching instance; no solver runs in a presentation. */
import clip from '../../assets/cornell-corridor/clip.json';
import traffic from '../../assets/cornell-campus-traffic/routes.json';
import {obstaclePosition,type ObstacleRobot} from './obstacle-model';
const {planning_seconds:basePlanningSeconds,...campus}=clip;
export const cornellCorridor={...campus, basePlanningSeconds,
  metric:`${clip.robots.length+traffic.length} drones · ${clip.obstacles.length} obstacle spheres`,
  robots:[...clip.robots,...traffic]};
export const cornellBoundActive=(time:number)=>clip.traces.map(trace=>trace.intervals.some(([a,b])=>time>=a&&time<=b)||trace.contacts.some(([t])=>Math.abs(time-t)<1e-8));
/** Exact derivative Beziers, with x coordinates linear in physical time. */
export function corridorPlotPieces(robot:ObstacleRobot,derivative:number,axis:number,origin=0){
  return robot.coefficients.map((_,i)=>{
    const a=robot.knots[i],b=robot.knots[i+1],h=(b-a)/3;
    const p=obstaclePosition(robot,a,derivative)[axis]-origin;
    // Evaluate the left polynomial at its right endpoint: acceleration can jump.
    const c=robot.coefficients[i],s=b-a;
    const evaluate=(order:number)=>c.reduce((sum,row,k)=>{
      if(k<order)return sum;let factor=1;for(let n=0;n<order;n++)factor*=k-n;
      return sum+row[axis]*factor*s**(k-order);
    },0);
    const q=evaluate(derivative)-origin;
    return [[a,p],[a+h,p+h*obstaclePosition(robot,a,derivative+1)[axis]],
      [b-h,q-h*evaluate(derivative+1)],[b,q]];
  });
}
