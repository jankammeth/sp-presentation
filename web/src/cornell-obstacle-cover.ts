/** Analytic sphere volumes; GPU in the browser, equivalent CPU pass for stills. */
import theme from '../generated/theme.json';
import cover from '../../assets/cornell-corridor/cover.json';
import type {Primitive} from './obstacle-depth';
import {curvePoint,type Vec} from './obstacle-model';
import {createObstacleGpu,type ProjectedSphere} from './cornell-obstacle-gpu';

export const cornellObstacleCover=cover;
const S=theme.CORNELL_OBSTACLES,B=theme.BUILDING_OBSTACLES;
const dot=(p:Vec,q:Vec)=>p.reduce((s,v,k)=>s+v*q[k],0);
type Projection={project:(p:Vec)=>number[];direction:number[]};
type Layer={canvas:any;ctx:CanvasRenderingContext2D};
let layerFactory:((w:number,h:number)=>Layer)|undefined,layer:Layer|undefined;
let gpu:ReturnType<typeof createObstacleGpu>|undefined;
export function setObstacleLayerFactory(factory:typeof layerFactory){layerFactory=factory;layer=undefined;}
function makeLayer(w:number,h:number):Layer{
  if(layerFactory)return layerFactory(w,h);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  return {canvas,ctx:canvas.getContext('2d')!};
}

/** The building shows through the cover as an x-ray reference. Foreground
 * drones, paths and plaza occlude it, using the scene's nearest actual depth.
 * Path drawing remains exact Canvas Béziers; small quads only mask their ink.
 */
export function obstacleOcclusionGeometry(primitives:Primitive[],layout:Projection){
  const vertices:number[]=[];
  const project=(p:Vec)=>[...layout.project(p),dot(p,layout.direction)];
  const triangle=(a:Vec,b:Vec,c:Vec,mask:number)=>vertices.push(...a,mask,...b,mask,...c,mask);
  for(const p of primitives){
    if((p.opaque||p.part==='endpoint')&&p.normal){
      const points=p.points.map(project),mask=['tower','wing','roof'].includes(p.part??'')?0:1;
      for(let k=1;k<points.length-1;k++)triangle(points[0],points[k],points[k+1],mask);
    }else if(p.part==='route'&&p.bezier&&Number(p.attributes.match(/opacity="([^"]+)"/)?.[1])>.5){
      const points=Array.from({length:49},(_,i)=>project(curvePoint(p.points,i/48)));
      for(let k=1;k<points.length;k++){
        const a=points[k-1],b=points[k],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<1e-6)continue;
        const width=p.strokeWidth??B.path_width;
        const dx=-(b[1]-a[1])/length*width/2,dy=(b[0]-a[0])/length*width/2;
        const v=[a,b].flatMap(p=>[[p[0]+dx,p[1]+dy,p[2]],[p[0]-dx,p[1]-dy,p[2]]]);
        triangle(v[0],v[1],v[2],1);triangle(v[1],v[2],v[3],1);
      }
    }
  }
  return new Float32Array(vertices);
}

/** Same projected triangles and nearest-depth rule as the GPU mask pass. */
export function rasterObstacleDepth(geometry:Float32Array,left:number,top:number,width:number,height:number,scale:number){
  const depth=new Float32Array(width*height).fill(-Infinity),mask=new Uint8Array(width*height);
  for(let k=0;k<geometry.length;k+=12){
    const vertices=[0,4,8].map(i=>[(geometry[k+i]-left)*scale,(geometry[k+i+1]-top)*scale,geometry[k+i+2]]);
    const [a,b,c]=vertices,den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
    if(Math.abs(den)<1e-8)continue;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))/den;
      const v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))/den,w=1-u-v;
      if(u<0||v<0||w<0)continue;
      const i=y*width+x,z=u*a[2]+v*b[2]+w*c[2];if(z>depth[i]){depth[i]=z;mask[i]=geometry[k+3];}
    }
  }
  return {depth,mask};
}

const normalize=(v:number[])=>{const length=Math.hypot(...v);return v.map(x=>x/length);};
const light=normalize(S.cover_light),half=normalize([light[0],light[1],light[2]+1]);
export function sphereSurfaceColor(nx:number,ny:number,nz:number){
  const diffuse=Math.max(0,nx*light[0]+ny*light[1]+nz*light[2]);
  const specular=S.cover_specular*Math.max(0,nx*half[0]+ny*half[1]+nz*half[2])**S.cover_shininess;
  const shade=S.cover_ambient+(1-S.cover_ambient)*diffuse;
  return S.cover_shadow.map((v,k)=>Math.min(255,v+(S.cover_highlight[k]-v)*shade+255*specular));
}

function cpuSurface(spheres:ProjectedSphere[],geometry:Float32Array){
  const scale=S.cover_raster_scale;
  const left=Math.floor(Math.min(...spheres.map(s=>s.screen[0]-B.scale*s.radius))-2),top=Math.floor(Math.min(...spheres.map(s=>s.screen[1]-B.scale*s.radius))-2);
  const width=Math.ceil((Math.max(...spheres.map(s=>s.screen[0]+B.scale*s.radius))+2-left)*scale);
  const height=Math.ceil((Math.max(...spheres.map(s=>s.screen[1]+B.scale*s.radius))+2-top)*scale);
  if(!layer||layer.canvas.width!==width||layer.canvas.height!==height)layer=makeLayer(width,height);
  const {depth,mask}=rasterObstacleDepth(geometry,left,top,width,height,scale);
  const nearest=new Float32Array(width*height).fill(-Infinity),owner=new Int16Array(width*height).fill(-1);
  const projected=spheres.map(s=>({x:(s.screen[0]-left)*scale,y:(s.screen[1]-top)*scale,r:s.radius*B.scale*scale,...s}));
  projected.forEach((s,index)=>{
    const x0=Math.max(0,Math.floor(s.x-s.r)),x1=Math.min(width-1,Math.ceil(s.x+s.r));
    const y0=Math.max(0,Math.floor(s.y-s.r)),y1=Math.min(height-1,Math.ceil(s.y+s.r));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const nx=(x+.5-s.x)/s.r,ny=(y+.5-s.y)/s.r,q=nx*nx+ny*ny;if(q>=1)continue;
      const i=y*width+x,z=s.depth+s.radius*Math.sqrt(1-q);
      if(z<=nearest[i]||mask[i]&&z<depth[i]-1e-5)continue;
      nearest[i]=z;owner[i]=index;
    }
  });
  const pixels=layer.ctx.createImageData(width,height),data=pixels.data;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;if(owner[i]<0)continue;const s=projected[owner[i]];
    const nx=(x+.5-s.x)/s.r,ny=(y+.5-s.y)/s.r,q=nx*nx+ny*ny;
    const color=sphereSurfaceColor(nx,ny,Math.sqrt(Math.max(0,1-q)));
    for(let k=0;k<3;k++)data[4*i+k]=color[k];
    data[4*i+3]=255*Math.min(1,s.r*(1-Math.sqrt(q)));
  }
  layer.ctx.putImageData(pixels,0,0);return {canvas:layer.canvas,left,top,width:width/scale,height:height/scale};
}

export function drawCornellObstacleCover(ctx:CanvasRenderingContext2D,layout:Projection,primitives:Primitive[],opacity:number){
  if(opacity<=0)return 'none';
  const spheres=cover.spheres.map(s=>({...s,screen:layout.project(s.center),depth:dot(s.center,layout.direction)}));
  const geometry=obstacleOcclusionGeometry(primitives,layout);
  // Keep the presenter fade, but retain enough material opacity for 3D lighting.
  const strength=opacity>=B.cover_flight_opacity
    ?S.cover_flight_opacity+(S.cover_reveal_opacity-S.cover_flight_opacity)*(opacity-B.cover_flight_opacity)/(B.cover_reveal_opacity-B.cover_flight_opacity)
    :S.cover_flight_opacity*opacity/B.cover_flight_opacity;
  if(gpu===undefined&&typeof document!=='undefined'&&!layerFactory){
    try{gpu=createObstacleGpu();}catch(error){console.warn('Sphere GPU pass unavailable; using Canvas fallback.',error);gpu=null;}
  }
  ctx.save();ctx.globalAlpha=strength;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  let backend='canvas';
  if(gpu?.draw(geometry,spheres)){ctx.drawImage(gpu.canvas,...S.scene_clip as [number,number,number,number]);backend='webgl2';}
  else{const surface=cpuSurface(spheres,geometry);ctx.drawImage(surface.canvas,surface.left,surface.top,surface.width,surface.height);}
  ctx.restore();return backend;
}
