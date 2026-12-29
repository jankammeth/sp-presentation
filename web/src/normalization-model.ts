/** Coordinate changes of the saved curve, independent of drawing and timing.
 * Notation: SICON elements/rem_nondimensionalization_body.tex and
 * sections/results/zero_endpoint_velocities.tex (2026-10-29).
 * Only units and an orthonormal frame change. No new solution is constructed.
 */
import {relativeScene as scene,relative,relativeBezier,planeNormal,contactTime} from './relative-model';
import type {Vec} from './model';
export type Point=[number,number];
const azimuth=Math.atan2(planeNormal[0],planeNormal[1]);
const elevation=Math.atan2(planeNormal[2],Math.hypot(planeNormal[0],planeNormal[1]));
// Orthonormal, y-up basis of the preceding website camera's final planar view.
export const viewBasis:Vec[]=[
  [Math.cos(azimuth),-Math.sin(azimuth),0],
  [-Math.sin(azimuth)*Math.sin(elevation),-Math.cos(azimuth)*Math.sin(elevation),Math.cos(elevation)],
];
export const planar=(p:Vec):Point=>viewBasis.map(e=>e.reduce((s,x,i)=>s+x*p[i],0)) as Point;
export const rotate=(p:Point,angle:number):Point=>[
  Math.cos(angle)*p[0]-Math.sin(angle)*p[1],
  Math.sin(angle)*p[0]+Math.cos(angle)*p[1],
];
const initial=planar(relative(0));
export const orientationAngle=-Math.atan2(initial[1],initial[0]);
export const reflectionSign=rotate(planar(relative(scene.duration)),orientationAngle)[1]<0?-1:1;
export function normalizedPoint(p:Vec):Point{
  const [x,y]=rotate(planar(p),orientationAngle);
  return [x/scene.separation,reflectionSign*y/scene.separation];
}
export const normalizedPosition=(tHat:number)=>normalizedPoint(relative(tHat*scene.duration));
export const normalizedBezier=()=>relativeBezier().map(piece=>piece.map(normalizedPoint));
export const normalizedEndpoints={initial:normalizedPosition(0),final:normalizedPosition(1)};
export const normalizedContactTime=contactTime/scene.duration;
export {scene,relative,relativeBezier,contactTime};
