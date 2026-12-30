import type {DepthTree,ScenePrimitive} from '../vendor/building-depth';
import {splitCurveAtPlane} from './obstacle-model';
export type Primitive=ScenePrimitive&{bezier?:boolean;strokeWidth?:number;routeKind?:'trace'|'remaining';robot?:number};
type Plane=NonNullable<DepthTree['plane']>;
const dot=(a:number[],b:number[])=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const epsilon=1e-8;

// Most faces and entire Bézier control hulls lie on one side. Only allocate
// intersection geometry when the plane actually cuts through the hull.
function distribute(items:Primitive[],plane:Plane,front:Primitive[],back:Primitive[],coplanar:Primitive[]){
  const {normal,offset}=plane,nx=normal[0],ny=normal[1],nz=normal[2];
  for(const p of items){
    const points=p.points;
    let positive=false,negative=false;
    for(let k=0;k<points.length;k++){
      const q=points[k],d=q[0]*nx+q[1]*ny+q[2]*nz-offset;
      if(d>epsilon)positive=true;
      else if(d< -epsilon)negative=true;
      if(positive&&negative)break;
    }
    if(!positive||!negative){
      (positive?front:negative?back:coplanar).push(p);
    }else if(p.bezier){
      for(const part of splitCurveAtPlane(points,normal,offset)){
        const bin=part.side==='front'?front:part.side==='back'?back:coplanar;
        bin.push({...p,points:part.points});
      }
    }else{
      // Same edge clipping and winding as the website's partition, with no
      // distance array. Line segments have one edge and no closing edge.
      const positivePoints:number[][]=[],negativePoints:number[][]=[];
      let a=points[0],da=dot(a,normal)-offset;
      for(let i=1;i<=points.length;i++){
        if(da>=-epsilon)positivePoints.push(a);
        if(da<=epsilon)negativePoints.push(a);
        if(i===points.length&&!p.normal)break;
        const b=points[i%points.length],db=dot(b,normal)-offset;
        if((da>epsilon&&db< -epsilon)||(da< -epsilon&&db>epsilon)){
          const t=da/(da-db),cut=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
          positivePoints.push(cut);negativePoints.push(cut);
        }
        a=b;da=db;
      }
      front.push({...p,points:positivePoints});back.push({...p,points:negativePoints});
    }
  }
}

/** Traverse the static website BSP, partitioning moving geometry in the
 * same order on demand. No second tree needs to be built or walked per frame.
 * As in the website renderer, faces/lines precede curves in every leaf. */
export function orderObstacleScene(tree:DepthTree|null,moving:Primitive[],direction:number[]){
  const output:Primitive[]=[];
  function visit(node:DepthTree|null,items:Primitive[]){
    let plane=node?.plane;
    if(!plane){
      if(node?.coplanar.length)items=node.coplanar.concat(items);
      const splitter=items.find(p=>p.normal);
      if(!splitter){
        for(const p of items)if(!p.bezier)output.push(p);
        for(const p of items)if(p.bezier)output.push(p);
        return;
      }
      plane={normal:splitter.normal!,offset:dot(splitter.points[0],splitter.normal!)};
    }
    const front:Primitive[]=[],back:Primitive[]=[],coplanar:Primitive[]=[];
    distribute(items,plane,front,back,coplanar);
    const fromFront=dot(direction,plane.normal)>=0;
    const frontNode=node?.front??null,backNode=node?.back??null;
    visit(fromFront?backNode:frontNode,fromFront?back:front);
    if(node?.plane)for(const p of node.coplanar)if(!p.normal||dot(p.normal,direction)>epsilon)output.push(p);
    for(const p of coplanar)if(!p.bezier&&(!p.normal||dot(p.normal,direction)>epsilon))output.push(p);
    for(const p of coplanar)if(p.bezier)output.push(p);
    visit(fromFront?frontNode:backNode,fromFront?front:back);
  }
  visit(tree,moving);return output;
}
