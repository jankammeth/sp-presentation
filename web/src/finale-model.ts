/** Saved evidence and physical trajectories, independent of drawing and wall time. */
import accuracy from '../../assets/accuracy-comparison/accuracy.json';
import fleet from '../../assets/fleet-scaling/fleet-scaling.json';
import spatialArchive from '../../assets/data/spatial.json';
import {position,closestPair,type Scene} from '../vendor/website-math';
import {bezierSegments,type Vec} from './model';
import {archive as helix,position as helixPosition} from './title-model';
import timing from '../../assets/title-slide/timing.json';
import validation from '../../assets/title-slide/validation.json';
export {accuracy,fleet,position,bezierSegments,helix,helixPosition,timing,validation};
export const spatial=spatialArchive as Scene;
export const contacts=[...spatial.contacts].sort((a,b)=>a.time-b.time);
export const separation=(t:number)=>closestPair(spatial.robots.map(r=>position(r,t))).distance;
export const raised=(p:Vec,lift:number):Vec=>[p[0],p[1],p[2]+lift];
// Each exact contact gets a speaking-visible dwell; all motion remains on one clock.
export function contactTour(progress:number){
  const index=Math.min(contacts.length-2,Math.floor(progress*(contacts.length-1)));
  const local=Math.min(1,(progress*(contacts.length-1)-index)/.6);
  return contacts[index].time+(contacts[index+1].time-contacts[index].time)*local;
}
export const spatialTimes=[...new Set([
  ...Array.from({length:451},(_,i)=>i*spatial.duration/450),...contacts.map(c=>c.time),
])].sort((a,b)=>a-b);
export const spatialDistances=spatialTimes.map(t=>[t,separation(t)/spatial.separation]);

