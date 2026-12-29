/** Exact math and archived examples, independent of drawing and presenter time. */
import archive from '../../assets/contact-theory/examples.json';
export type Point=[number,number];
export type Curve={knots:number[];coefficients:number[][][];cost:number;minimum:number;mass:number};
export const d0=archive.d0;
export const initial:Point=[d0,0];
export const safeEnd:Point=[1.25,1.50];
export const pairAt=(progress:number)=>archive.frames[Math.round(Math.max(0,Math.min(1,progress))*(archive.frames.length-1))];
export const offAxis=pairAt(0),symmetric=pairAt(1);
export function evaluate(curve:Curve,t:number,derivative=0,side:'left'|'right'='right'):Point{
  const i=t<.5||(t===.5&&side==='left')?0:1,u=t-curve.knots[i],c=curve.coefficients[i];
  return [0,1].map(k=>{
    let sum=0;
    for(let j=derivative;j<4;j++){
      let multiplier=1;for(let q=0;q<derivative;q++)multiplier*=j-q;
      sum+=multiplier*c[j][k]*u**(j-derivative);
    }
    return sum;
  }) as Point;
}
export const blockedEnd=evaluate(offAxis.near,1);
export const lerp=(a:Point,b:Point,u:number):Point=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
export function freePosition(a:Point,b:Point,t:number):Point{return lerp(a,b,t*t*(3-2*t));}
export function chordDistance(a:Point,b:Point){
  const v:Point=[b[0]-a[0],b[1]-a[1]],u=Math.max(0,Math.min(1,-(a[0]*v[0]+a[1]*v[1])/(v[0]**2+v[1]**2)));
  return {u,distance:Math.hypot(...lerp(a,b,u))};
}
export function freeMinimumTime(a:Point,b:Point){
  const u=chordDistance(a,b).u;let low=0,high=1;
  for(let i=0;i<55;i++){const t=(low+high)/2;if(t*t*(3-2*t)<u)low=t;else high=t;}
  return (low+high)/2;
}
/** Exact cubic restriction and Bézier conversion, also for partial ink traces. */
export function bezier(curve:Curve,start=0,end=1):Point[][]{
  const pieces:Point[][]=[];
  for(let i=0;i<2;i++){
    const a=Math.max(start,curve.knots[i]),b=Math.min(end,curve.knots[i+1]);if(b<=a)continue;
    const p=evaluate(curve,a,0,'right'),q=evaluate(curve,b,0,'left');
    const v=evaluate(curve,a,1,'right'),w=evaluate(curve,b,1,'left'),h=(b-a)/3;
    pieces.push([p,[p[0]+h*v[0],p[1]+h*v[1]],[q[0]-h*w[0],q[1]-h*w[1]],q]);
  }
  return pieces;
}
export function localPerturbation(t:number):Point{
  // Compact C2 bump supported strictly inside the first free interval.
  const p=evaluate(symmetric.near,t),s=(t-.08)/.29;
  if(s<=0||s>=1)return p;
  return [p[0],p[1]+.22*64*s**3*(1-s)**3];
}
const arcSamples=archive.arc.samples;
export const arcTimes=[arcSamples[0][0],arcSamples[arcSamples.length-1][0]];
export const arcAngles=arcSamples.map(s=>Math.atan2(s[2],s[1]));
for(let i=1;i<arcAngles.length;i++){
  while(arcAngles[i]-arcAngles[i-1]>Math.PI)arcAngles[i]-=2*Math.PI;
  while(arcAngles[i]-arcAngles[i-1]<-Math.PI)arcAngles[i]+=2*Math.PI;
}
// Reorient the saved interval into the upper half of the diagram.
const arcRotation=Math.PI/2-(arcAngles[0]+arcAngles[arcAngles.length-1])/2;
export const arcStart=arcAngles[0]+arcRotation,arcEnd=arcAngles[arcAngles.length-1]+arcRotation;
export function arcPosition(time:number):Point{
  let i=1;while(i<arcSamples.length-1&&arcSamples[i][0]<time)i++;
  const u=Math.max(0,Math.min(1,(time-arcSamples[i-1][0])/(arcSamples[i][0]-arcSamples[i-1][0])));
  const angle=arcRotation+arcAngles[i-1]+u*(arcAngles[i]-arcAngles[i-1]);
  return [Math.cos(angle),Math.sin(angle)];
}
