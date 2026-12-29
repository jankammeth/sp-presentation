/** One archived joint solution, viewed as coupled pairwise encounters.
 * Provenance: assets/data/sources.json. This is the website's five-robot
 * teaching example, not a collection of separately solved pair trajectories.
 */
import archive from '../../assets/data/spatial.json';
import {position,closestPair,type Scene} from '../vendor/website-math';
import theme from '../generated/theme.json';
export {position};
export {bezierSegments,type Vec} from './model';
export const couplingFleet=archive as Scene;
export const couplingContacts=[...couplingFleet.contacts].sort((a,b)=>a.time-b.time);
export const couplingSeparation=(time:number)=>closestPair(couplingFleet.robots.map(r=>position(r,time))).distance;
export const couplingDistanceTimes=[...new Set([
  ...Array.from({length:theme.FLEET_COUPLING.timeline_samples+1},(_,i)=>i*couplingFleet.duration/theme.FLEET_COUPLING.timeline_samples),
  ...couplingContacts.map(c=>c.time),
])].sort((a,b)=>a-b);
export const couplingDistances=couplingDistanceTimes.map(t=>[t,couplingSeparation(t)/couplingFleet.separation]);
export function couplingAt(time:number){
  const contacts=couplingContacts.filter(c=>c.time<=time+1e-9);
  const active=couplingContacts.find(c=>Math.abs(c.time-time)<1e-9);
  return {time,positions:couplingFleet.robots.map(r=>position(r,time)),contacts,active};
}
