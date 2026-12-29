/** Archived F, P and A teaching examples. No drawing, solving or changed states. */
import {examples,jet,support,type Example,type Point} from './catalogue-model';
export const constructionKinds=['free','point','arc'] as const;
export type ConstructionKind=typeof constructionKinds[number];
function sketch(kind:ConstructionKind,example:Example){
  const contact=support(example),knots=[0];
  for(const part of example.parts)knots.push(knots.at(-1)!+part.duration);
  let normal:Point;
  if(kind==='point')normal=jet(example,contact.atoms[0]);
  else if(kind==='arc'){
    const [a,b]=contact.arcs[0],ra=jet(example,a),rb=jet(example,b);
    normal=[ra[0]+rb[0],ra[1]+rb[1]];
  }else{
    const a=jet(example,0),b=jet(example,example.duration);
    normal=[b[1]-a[1],a[0]-b[0]];
  }
  const rotation=Math.PI/2-Math.atan2(normal[1],normal[0]);
  return {kind,example,contact,knots,rotation};
}
export const constructionSketches=[sketch('free',examples.F),sketch('point',examples.P),sketch('arc',examples.A)];
export type ConstructionSketch=typeof constructionSketches[number];
/** Reaction locations follow the saved physical time; glyph density is a display choice. */
export function constructionReactionTimes(sketch:ConstructionSketch,arcCount:number){
  if(sketch.kind==='point')return sketch.contact.atoms;
  if(sketch.kind!=='arc')return [];
  const [a,b]=sketch.contact.arcs[0];
  return Array.from({length:arcCount},(_,i)=>a+(i+1)/(arcCount+1)*(b-a));
}
