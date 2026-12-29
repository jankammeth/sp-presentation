/** Archived physical iterates and deterministic presentation choreography.
 * Tween geometry is explicitly a visual transition, never another solved iterate.
 */
import archive from '../../assets/data/scp-iterations.json';
import theme from '../generated/theme.json';
import {smooth} from './model';
import type {Robot} from '../vendor/website-math';
export const scp=archive;
export const iterates=archive.iterations as (typeof archive.iterations[number]&{robots:Robot[]})[];
export const lastIteration=iterates.length-1;
// One representative same-time pair; keep its identity throughout every update.
export const focusNode=scp.times.reduce((best,_,j)=>{
  const separation=(k:number)=>Math.hypot(...iterates[0].points[0][k].map((x,d)=>x-iterates[0].points[1][k][d]));
  return separation(j)<separation(best)?j:best;
},0);
const S=theme.SCP;
export type Point3=[number,number,number];
const lerp=(a:number[],b:number[],u:number)=>a.map((x,d)=>x+(b[d]-x)*u) as Point3;
const ramp=(u:number,a:number,b:number)=>smooth((u-a)/(b-a));

/** Supporting half-planes of the safety discs. With a frozen unit normal n,
 * their signed gap is n·(x1-x2)-R: exactly the joint SCP inequality. Drawing
 * tangent fronts instead of a fixed-centroid slice associates each plane with
 * its own sample and remains meaningful when both robots move.
 */
export function supportHalfplanes(normalIteration:number,node:number,positionIteration=normalIteration){
  const normal=iterates[normalIteration].normals[node];
  const points=iterates[positionIteration].points;
  return [1,-1].map((sign,i)=>({
    anchor:points[i][node].map((x,d)=>x-sign*scp.separation*normal[d]/2),
    outward:normal.map(x=>sign*x),
  }));
}
export const stages=['collision','discretize','linearize',
  ...iterates.slice(1).map(it=>`iteration-${it.index}`),'settled'];
export const firstIterationStage=3;
export const finalStage=stages.length-1;
export const durations=[0,S.discretize_seconds,S.linearize_seconds,
  ...iterates.slice(1).map(it=>it.index===1?S.first_iteration_seconds:S.iteration_seconds),S.finish_seconds];

export function scpFrame(stage:number,progress=1){
  const u=Math.max(0,Math.min(1,progress));
  const updating=stage>=firstIterationStage&&stage<finalStage;
  const iteration=updating?stage-firstIterationStage+1:stage===finalStage?lastIteration:0;
  const previous=updating?iteration-1:iteration;
  const move=updating?ramp(u,S.move_start,S.move_end):1;
  const refit=updating?ramp(u,S.refit_start,S.refit_end):1;
  const clean=stage===finalStage?1-smooth(u):1;
  const transition=updating&&move>0&&move<1;
  // A dim-and-redraw beat makes even subpixel converged updates perceptible.
  // Only the drawing opacity changes; positions/normals remain the archived ones.
  const boundaryBase=updating?1-(1-S.halfplane_refresh_dim)*ramp(u,S.move_end,S.refit_start):1;
  return {stage,u,iteration,previous,move,refit,updating,transition,
    boundaryBase,
    // Only these integer states may be described as actual solver solutions.
    settledIteration:transition?null:move===0?previous:iteration,
    droneFade:stage===0?0:stage===1?ramp(u,0,.45):1,
    nodes:stage===0?0:stage===1?ramp(u,.28,1):1,
    // The small R/2 safety-disc arcs persist through every recorded update.
    circles:stage<2?0:(stage===2?ramp(u,0,.20):1)*clean,
    planes:stage<2?0:clean,
    planeReveal:stage===2?ramp(u,.25,.65):stage>2?1:0,
  };
}
export type SCPFrame=ReturnType<typeof scpFrame>;

/** Rendering-only tween: its endpoints are archived; its interior is not a QP solution.
 * The same weight moves the full cubics, every time sample, and its safety guides.
 */
export function transitionGeometry(frame:SCPFrame){
  const a=iterates[frame.previous],b=iterates[frame.iteration];
  const robots=a.robots.map((robot,i)=>({knots:robot.knots,
    coefficients:robot.coefficients.map((piece,k)=>piece.map((c,j)=>
      lerp(c,b.robots[i].coefficients[k][j],frame.move)))})) as Robot[];
  const points=a.points.map((path,i)=>path.map((p,j)=>lerp(p,b.points[i][j],frame.move)));
  const planes=scp.times.map((_,j)=>{
    // All normals refit together, after the nodes settle into the actual QP candidate.
    const n=lerp(a.normals[j],b.normals[j],frame.refit),norm=Math.hypot(...n);
    const normal=n.map(x=>x/norm);
    return [1,-1].map((sign,i)=>({anchor:points[i][j].map((x,d)=>x-sign*scp.separation*normal[d]/2),
      outward:normal.map(x=>sign*x)}));
  });
  return {robots,points,planes};
}

/** Inward R/2 arrows terminate at the facing tangents of both safety discs.
 * The signed gap of the tangent fronts remains n·(x_i-x_j)-R while both
 * samples move. Each guide uses the current frozen/refitting plane normal.
 */
export function safetyGuides(geometry:ReturnType<typeof transitionGeometry>,node=focusNode){
  return geometry.planes[node].map(({anchor,outward},i)=>{
    const normal=outward.map(x=>-x);
    return {center:geometry.points[i][node],normal,anchor,tangent:[-normal[1],normal[0],0]};
  });
}
export function nodeReveal(progress:number,node:number){
  return ramp(progress,node/(scp.times.length-1)*.80,node/(scp.times.length-1)*.80+.20);
}
export class SCPPlayback {
  stage=0;elapsed=0;playing=false;private last=0;
  get duration(){return durations[this.stage];}
  get complete(){return this.elapsed>=this.duration;}
  get frame(){return scpFrame(this.stage,this.duration?this.elapsed/this.duration:1);}
  update(now:number){
    if(!this.playing)return;
    this.elapsed+=Math.max(0,now-this.last)/1000;this.last=now;
    // After click two, internal phases share one uninterrupted presentation clock.
    while(this.complete){
      if(this.stage<2||this.stage===finalStage){this.elapsed=this.duration;this.playing=false;break;}
      this.elapsed-=this.duration;this.stage++;
    }
  }
  pause(now:number){this.update(now);this.playing=false;}
  select(stage:number,now:number,animate=true){this.stage=Math.max(0,Math.min(finalStage,stage));this.elapsed=animate?0:this.duration;this.last=now;this.playing=animate&&this.duration>0;}
  forward(now:number){
    // Linearization, saved updates and guide fade are one presenter cue.
    // Next skips the whole cue, including when a hidden tab paused it.
    if(this.stage>=2){this.select(finalStage,now,false);return 'advance';}
    this.select(this.stage+1,now);return 'hold';
  }
  back(now:number){
    if(this.stage===0)return 'previous';
    this.select(this.stage>=2?1:0,now,false);return 'hold';
  }
}
