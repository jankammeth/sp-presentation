import {buildDepthTree,partition,type DepthTree,type ScenePrimitive} from '../vendor/building-depth';
import {splitCurveAtPlane} from './obstacle-model';
export type Primitive=ScenePrimitive&{bezier?:boolean;strokeWidth?:number;routeKind?:'trace'|'remaining';robot?:number};
/** Website BSP order extended to split cubic paths at their exact plane intersections. */
export function orderObstacleScene(tree:DepthTree|null,moving:Primitive[],direction:number[]){
  const output:Primitive[]=[];
  const visit=(node:DepthTree|null,extras:Primitive[])=>{
    if(!node?.plane){
      const ordinary=[...(node?.coplanar??[]),...extras.filter(p=>!p.bezier)],curves=extras.filter(p=>p.bezier);
      const otherTree=buildDepthTree(ordinary);
      if(otherTree?.plane)visit(otherTree,curves);else output.push(...ordinary,...curves);
      return;
    }
    const bins:{front:Primitive[];back:Primitive[];coplanar:Primitive[]}={front:[],back:[],coplanar:[]};
    for(const p of extras){
      if(p.bezier){for(const part of splitCurveAtPlane(p.points,node.plane.normal,node.plane.offset))bins[part.side].push({...p,points:part.points});}
      else{const parts=partition(p,node.plane);for(const key of ['front','back','coplanar'] as const)if(parts[key])bins[key].push(parts[key]!);}
    }
    const fromFront=direction.reduce((s,v,k)=>s+v*node.plane!.normal[k],0)>=0;
    visit(fromFront?node.back:node.front,fromFront?bins.back:bins.front);
    for(const p of [...node.coplanar,...bins.coplanar])if(!p.normal||p.normal.reduce((s,v,k)=>s+v*direction[k],0)>1e-8)output.push(p);
    visit(fromFront?node.front:node.back,fromFront?bins.front:bins.back);
  };
  visit(tree,moving);return output;
}
