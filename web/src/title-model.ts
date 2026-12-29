import archive from '../../assets/title-slide/archive.json';
type Vec=[number,number,number];

// Evaluate the original archived cubics in physical time, independently of drawing.
export function position(i:number,t:number):[number,number,number]{
  let j=archive.offsets[i];
  const end=archive.offsets[i+1];
  while(j+1<end && archive.local_times[j+i+1]<=t)j++;
  const u=t-archive.local_times[j+i], c=archive.local_coefficients[j];
  return [0,1,2].map(k=>c[0][k]+u*(c[1][k]+u*(c[2][k]+u*c[3][k]))) as [number,number,number];
}

// Fixed footprint from the archive, rather than a square chosen by the renderer.
export const startBounds=Array.from({length:archive.n},(_,i)=>position(i,0)).reduce(
  (bounds,p)=>({min:bounds.min.map((v,k)=>Math.min(v,p[k])) as Vec,
    max:bounds.max.map((v,k)=>Math.max(v,p[k])) as Vec}),
  {min:[Infinity,Infinity,Infinity] as Vec,max:[-Infinity,-Infinity,-Infinity] as Vec});

/** Exact Bézier pieces over any forward or reverse portion of a saved path. */
export function trailPieces(i:number,from:number,to:number):Vec[][]{
  if(from===to)return [];
  const begin=archive.offsets[i],end=archive.offsets[i+1],low=Math.min(from,to),high=Math.max(from,to);
  const knots=archive.local_times.slice(begin+i+1,end+i).filter(t=>t>low&&t<high);
  const times=[from,...(to>from?knots:knots.reverse()),to],pieces:Vec[][]=[];
  for(let n=1;n<times.length;n++){
    const a=times[n-1],b=times[n],mid=(a+b)/2;
    let j=begin;while(j+1<end&&archive.local_times[j+i+1]<=mid)j++;
    const c=archive.local_coefficients[j],origin=archive.local_times[j+i],h=b-a;
    const point=(time:number)=>{const u=time-origin;return [0,1,2].map(k=>c[0][k]+u*(c[1][k]+u*(c[2][k]+u*c[3][k]))) as Vec;};
    const velocity=(time:number)=>{const u=time-origin;return [0,1,2].map(k=>c[1][k]+2*u*c[2][k]+3*u*u*c[3][k]) as Vec;};
    const p0=point(a),p3=point(b),v0=velocity(a),v1=velocity(b);
    pieces.push([p0,p0.map((v,k)=>v+h*v0[k]/3) as Vec,p3.map((v,k)=>v-h*v1[k]/3) as Vec,p3]);
  }
  return pieces;
}
export {archive};
