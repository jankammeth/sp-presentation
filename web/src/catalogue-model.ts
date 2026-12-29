/** Archived physical jets. No renderer, solver or interpolation of solutions. */
import archive from '../../assets/contact-catalogue/catalogue.json';
import transitionArchive from '../../assets/contact-catalogue/transitions.json';
export type Point=[number,number];
export type Part={kind:string;duration:number;coeff?:number[][];samples?:number[][];g?:number};
export type Example={label:string;parts:Part[];rotation:number;flip:number;duration:number;endpoint:number[];d0:number};
export const families=['F','P','PP','PPP','A','PA','AP','PAP'] as const;
export const examples=archive.examples as Record<string,Example>;
export const linked=archive.linked as Example[];
export const panels=archive.panels;
export const transitionStates=transitionArchive.states;
export function transitionState(stage:number,progress:number){
  const stops=[0,40,80,160,200],end=stops[stage],start=stops[Math.max(0,stage-1)];
  return transitionStates[Math.round(start+(end-start)*Math.max(0,Math.min(1,progress)))];
}
export function squaredClearance(ex:Example,time:number){const r=jet(ex,time);return r[0]**2+r[1]**2-1;}
export const rotate=(p:Point,a:number,flip=1):Point=>[Math.cos(a)*p[0]-Math.sin(a)*p[1],flip*(Math.sin(a)*p[0]+Math.cos(a)*p[1])];
export const cross=(a:Point,b:Point)=>a[0]*b[1]-a[1]*b[0];
export function partJet(part:Part,u:number,order=0):Point{
  const h=part.duration;
  if(part.kind==='cubic'){
    const c=part.coeff!;
    return [0,1].map(k=>{let v=0;for(let j=order;j<=3;j++){let m=1;for(let q=0;q<order;q++)m*=j-q;v+=m*c[j][k]*u**(j-order)/h**order;}return v;}) as Point;
  }
  const samples=part.samples!,index=Math.max(0,Math.min(samples.length-2,Math.floor(u*(samples.length-1)))),a=samples[index],b=samples[index+1];
  const v=Math.max(0,Math.min(1,(u*h-a[0])/(b[0]-a[0]))),dt=b[0]-a[0];
  // Cubic Hermite of the saved angular jet, evaluated on its physical clock.
  const th=(2*v**3-3*v*v+1)*a[1]+(v**3-2*v*v+v)*dt*a[2]+(-2*v**3+3*v*v)*b[1]+(v**3-v*v)*dt*b[2];
  const w=a[2]+v*(b[2]-a[2]),acc=a[3]+v*(b[3]-a[3]),n:Point=[Math.cos(th),Math.sin(th)],e:Point=[-n[1],n[0]];
  if(order===0)return n;
  if(order===1)return [w*e[0],w*e[1]];
  if(order===2)return [-w*w*n[0]+acc*e[0],-w*w*n[1]+acc*e[1]];
  return [-3*w*acc*n[0]+(w**3-part.g!)*e[0],-3*w*acc*n[1]+(w**3-part.g!)*e[1]];
}
export function locate(ex:Example,time:number,side:'left'|'right'='right'){
  const t=Math.max(0,Math.min(ex.duration,time));let start=0;
  for(let i=0;i<ex.parts.length;i++){
    const part=ex.parts[i],end=start+part.duration;
    if(t<end-1e-12||side==='left'&&t<=end+1e-12||i===ex.parts.length-1)return {part,index:i,start,u:Math.max(0,Math.min(1,(t-start)/part.duration))};
    start=end;
  }
  throw new Error('Empty trajectory');
}
export function jet(ex:Example,time:number,order=0,side:'left'|'right'='right'):Point{
  const {part,u}=locate(ex,time,side);return rotate(partJet(part,u,order),ex.rotation,ex.flip);
}
export function invariants(ex:Example,time:number,side:'left'|'right'='right'){
  const [r,v,a,j]=[0,1,2,3].map(k=>jet(ex,time,k,side));
  return {gamma:cross(v,a)-cross(r,j),energy:(a[0]*a[0]+a[1]*a[1])/2-v[0]*j[0]-v[1]*j[1]};
}
export function support(ex:Example){
  let time=0;const atoms:number[]=[],arcs:[number,number][]=[];
  ex.parts.forEach((p,i)=>{if(p.kind==='arc')arcs.push([time,time+p.duration]);time+=p.duration;
    if(i<ex.parts.length-1&&p.kind==='cubic'&&ex.parts[i+1].kind==='cubic')atoms.push(time);
  });return {atoms,arcs};
}
export function controls(ex:Example,part:Part,start=0,end=1):Point[]{
  const p=partJet(part,start),q=partJet(part,end),v=partJet(part,start,1),w=partJet(part,end,1),h=part.duration*(end-start)/3;
  return [p,[p[0]+h*v[0],p[1]+h*v[1]], [q[0]-h*w[0],q[1]-h*w[1]],q].map(p=>rotate(p as Point,ex.rotation,ex.flip));
}
/** Bounds of the unit disk and exact cubic pieces after a display rotation. */
export function contactBounds(ex:Example,angle=0){
  const min:Point=[-1,-1],max:Point=[1,1];
  for(const part of ex.parts){
    if(part.kind!=='cubic')continue; // Every boundary arc lies on the unit disk.
    const c=part.coeff!.map(p=>rotate(rotate(p as Point,ex.rotation,ex.flip),angle));
    for(const k of [0,1]){
      const a=3*c[3][k],b=2*c[2][k],d=c[1][k],disc=b*b-4*a*d;
      const roots=Math.abs(a)<1e-12?(Math.abs(b)<1e-12?[]:[-d/b]):disc<0?[]:[(-b-Math.sqrt(disc))/(2*a),(-b+Math.sqrt(disc))/(2*a)];
      for(const t of [0,1,...roots.filter(t=>t>0&&t<1)]){
        const value=c[0][k]+t*(c[1][k]+t*(c[2][k]+t*c[3][k]));
        min[k]=Math.min(min[k],value);max[k]=Math.max(max[k],value);
      }
    }
  }
  return {min,max};
}
export const boundaryExample=(progress:number)=>linked[Math.round(Math.max(0,Math.min(1,progress))*80)];
export function curvature(ex:Example,time:number){const r=jet(ex,time),v=jet(ex,time,1),a=jet(ex,time,2);return v[0]**2+v[1]**2+r[0]*a[0]+r[1]*a[1];}

export function contactMass(ex:Example){const t=support(ex).atoms[0];if(t===undefined)return 0;const n=jet(ex,t),a=jet(ex,t,3,'left'),b=jet(ex,t,3);return n[0]*(b[0]-a[0])+n[1]*(b[1]-a[1]);}
