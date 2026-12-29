/** A saved five-robot teaching example, distinct from the fleet benchmark. */
import archive from '../../assets/data/spatial.json';
import {position,type Scene} from '../vendor/website-math';
import {bezierSegments} from './model';
export const keyframeScene=archive as Scene;
export {position};
export const keyframePaths=keyframeScene.robots.map(robot=>bezierSegments(robot,keyframeScene.duration)
  .map((points,k)=>({points,times:points.map((_,j)=>robot.knots[k]+j/3*(robot.knots[k+1]-robot.knots[k]))})));
