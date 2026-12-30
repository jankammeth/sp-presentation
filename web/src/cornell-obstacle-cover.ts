/** Analytic sphere volumes; GPU in the browser, equivalent CPU pass for stills. */
import theme from '../generated/theme.json';
import cover from '../../assets/cornell-corridor/cover.json';
import type {Primitive} from './obstacle-depth';
import type {Vec} from './obstacle-model';
import {createObstacleGpu,type ProjectedSphere} from './cornell-obstacle-gpu';

export const cornellObstacleCover=cover;
const S=theme.CORNELL_OBSTACLES,B=theme.BUILDING_OBSTACLES;
const dot=(p:Vec,q:Vec)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
type Projection={project:(p:Vec)=>number[];direction:number[]};
type Layer={canvas:any;ctx:CanvasRenderingContext2D};
let layerFactory:((w:number,h:number)=>Layer)|undefined;
let gpu:ReturnType<typeof createObstacleGpu>|undefined;
let surface:ReturnType<typeof makeSurface>|undefined;
export function setObstacleLayerFactory(factory:typeof layerFactory){layerFactory=factory;surface=undefined;}
function makeLayer(w:number,h:number):Layer{
  if(layerFactory)return layerFactory(w,h);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  return {canvas,ctx:canvas.getContext('2d')!};
}

// Only the live renderer shares this upload buffer across frames.
const maskSteps=48;
const maskStorage={data:new Float32Array(0)};
function vertex(data:Float32Array,i:number,x:number,y:number,z:number,mask:number){
  data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=mask;
}
/** The building shows through the cover as an x-ray reference. Foreground
 * drones, paths and plaza occlude it, using the scene's nearest actual depth.
 * Path drawing remains exact Canvas Béziers; small quads only mask their ink.
 */
export function obstacleOcclusionGeometry(primitives:Primitive[],layout:Projection,storage={data:new Float32Array(0)}){
  let size=0;
  for(const p of primitives){
    if((p.opaque||p.part==='endpoint')&&p.normal)size+=(p.points.length-2)*12;
    else if(p.part==='route'&&p.bezier)size+=maskSteps*24;
  }
  if(storage.data.length<size)storage.data=new Float32Array(Math.ceil(size*1.25));
  const vertices=storage.data;
  let cursor=0;
  const project=(p:Vec)=>{
    const q=layout.project(p);
    return [q[0],q[1],dot(p,layout.direction)];
  };
  for(const p of primitives){
    if((p.opaque||p.part==='endpoint')&&p.normal){
      const points=p.points.map(project),mask=['tower','wing','roof'].includes(p.part??'')?0:1;
      const a=points[0];
      for(let k=1;k<points.length-1;k++){
        const b=points[k],c=points[k+1];
        vertex(vertices,cursor,a[0],a[1],a[2],mask);
        vertex(vertices,cursor+4,b[0],b[1],b[2],mask);
        vertex(vertices,cursor+8,c[0],c[1],c[2],mask);
        cursor+=12;
      }
    }else if(p.part==='route'&&p.bezier&&Number(p.attributes.match(/opacity="([^"]+)"/)?.[1])>.5){
      // Orthographic projection is affine. Project the four control points
      // once, then stream each mask quad directly to the typed array.
      const [a,b,c,d]=p.points.map(project),halfWidth=(p.strokeWidth??B.path_width)/2;
      let x=a[0],y=a[1],z=a[2];
      for(let k=1;k<=maskSteps;k++){
        const t=k/maskSteps,u=1-t,w0=u*u*u,w1=3*u*u*t,w2=3*u*t*t,w3=t*t*t;
        const X=w0*a[0]+w1*b[0]+w2*c[0]+w3*d[0];
        const Y=w0*a[1]+w1*b[1]+w2*c[1]+w3*d[1];
        const Z=w0*a[2]+w1*b[2]+w2*c[2]+w3*d[2];
        const vx=X-x,vy=Y-y,length=Math.sqrt(vx*vx+vy*vy);
        if(length>=1e-6){
          const dx=-vy/length*halfWidth,dy=vx/length*halfWidth;
          vertex(vertices,cursor,x+dx,y+dy,z,1);
          vertex(vertices,cursor+4,x-dx,y-dy,z,1);
          vertex(vertices,cursor+8,X+dx,Y+dy,Z,1);
          vertex(vertices,cursor+12,x-dx,y-dy,z,1);
          vertex(vertices,cursor+16,X+dx,Y+dy,Z,1);
          vertex(vertices,cursor+20,X-dx,Y-dy,Z,1);
          cursor+=24;
        }
        x=X;y=Y;z=Z;
      }
    }
  }
  return vertices.subarray(0,cursor);
}

/** Same projected triangles and nearest-depth rule as the GPU mask pass. */
export function rasterObstacleDepth(geometry:Float32Array,left:number,top:number,width:number,height:number,scale:number,
  depth=new Float32Array(width*height),mask=new Uint8Array(width*height)){
  depth.fill(-Infinity);mask.fill(0);
  for(let k=0;k<geometry.length;k+=12){
    const ax=(geometry[k]-left)*scale,ay=(geometry[k+1]-top)*scale;
    const bx=(geometry[k+4]-left)*scale,by=(geometry[k+5]-top)*scale;
    const cx=(geometry[k+8]-left)*scale,cy=(geometry[k+9]-top)*scale;
    const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(den)<1e-8)continue;
    // Only visit pixel centers inside the triangle's bounding rectangle.
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
    const az=geometry[k+2],bz=geometry[k+6],cz=geometry[k+10],actor=geometry[k+3];
    for(let y=y0;y<=y1;y++){
      const uy=(cx-bx)*(y+.5-cy),vy=(ax-cx)*(y+.5-cy);
      for(let x=x0;x<=x1;x++){
        const u=((by-cy)*(x+.5-cx)+uy)/den;
        const v=((cy-ay)*(x+.5-cx)+vy)/den,w=1-u-v;
        if(u<0||v<0||w<0)continue;
        const i=y*width+x,z=u*az+v*bz+w*cz;
        if(z>depth[i]){depth[i]=z;mask[i]=actor;}
      }
    }
  }
  return {depth,mask};
}

const normalize=(v:number[])=>{const length=Math.hypot(...v);return v.map(x=>x/length);};
const light=normalize(S.cover_light),half=normalize([light[0],light[1],light[2]+1]);
function shadePixel(data:Uint8ClampedArray|number[],i:number,nx:number,ny:number,nz:number){
  const diffuse=Math.max(0,nx*light[0]+ny*light[1]+nz*light[2]);
  // The current material uses an integer power. Avoid a general-purpose pow
  // per lit pixel while retaining the theme's exponent for other materials.
  const h=Math.max(0,nx*half[0]+ny*half[1]+nz*half[2]),h2=h*h,h4=h2*h2,h8=h4*h4;
  const specular=S.cover_specular*(S.cover_shininess===30?h2*h4*h8*h8*h8:h**S.cover_shininess);
  const shade=S.cover_ambient+(1-S.cover_ambient)*diffuse;
  for(let k=0;k<3;k++){
    const v=S.cover_shadow[k];
    data[i+k]=Math.min(255,v+(S.cover_highlight[k]-v)*shade+255*specular);
  }
}
export function sphereSurfaceColor(nx:number,ny:number,nz:number){
  const color:number[]=[];shadePixel(color,0,nx,ny,nz);return color;
}

function makeSurface(width:number,height:number){
  const layer=makeLayer(width,height),size=width*height;
  return {...layer,pixels:layer.ctx.createImageData(width,height),depth:new Float32Array(size),
    mask:new Uint8Array(size),nearest:new Float32Array(size),owner:new Int16Array(size)};
}
function cpuSurface(spheres:ProjectedSphere[],geometry:Float32Array,scale:number){
  // Keep a stable pixel grid through the orbit and reuse all full-frame buffers.
  const [left,top,w,h]=S.scene_clip,width=Math.ceil(w*scale),height=Math.ceil(h*scale);
  if(!surface||surface.canvas.width!==width||surface.canvas.height!==height)surface=makeSurface(width,height);
  const {nearest,owner,depth,mask,pixels,ctx,canvas}=surface;
  rasterObstacleDepth(geometry,left,top,width,height,scale,depth,mask);
  nearest.fill(-Infinity);owner.fill(-1);
  const projected=spheres.map(s=>({x:(s.screen[0]-left)*scale,y:(s.screen[1]-top)*scale,r:s.radius*B.scale*scale,depth:s.depth,radius:s.radius}));
  for(let index=0;index<projected.length;index++){
    const s=projected[index];
    const x0=Math.max(0,Math.floor(s.x-s.r)),x1=Math.min(width-1,Math.ceil(s.x+s.r));
    const y0=Math.max(0,Math.floor(s.y-s.r)),y1=Math.min(height-1,Math.ceil(s.y+s.r));
    const inv=1/s.r;
    for(let y=y0;y<=y1;y++){
      const ny=(y+.5-s.y)*inv,ny2=ny*ny;
      for(let x=x0;x<=x1;x++){
        const nx=(x+.5-s.x)*inv,q=nx*nx+ny2;if(q>=1)continue;
        const i=y*width+x,z=s.depth+s.radius*Math.sqrt(1-q);
        if(z<=nearest[i]||mask[i]&&z<depth[i]-1e-5)continue;
        nearest[i]=z;owner[i]=index;
      }
    }
  }
  const data=pixels.data;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    if(owner[i]<0){data[4*i+3]=0;continue;}
    const s=projected[owner[i]],nx=(x+.5-s.x)/s.r,ny=(y+.5-s.y)/s.r,q=nx*nx+ny*ny;
    shadePixel(data,4*i,nx,ny,Math.sqrt(Math.max(0,1-q)));
    data[4*i+3]=255*Math.min(1,s.r*(1-Math.sqrt(q)));
  }
  ctx.putImageData(pixels,0,0);return {canvas,left,top,width:width/scale,height:height/scale};
}

export function drawCornellObstacleCover(ctx:CanvasRenderingContext2D,layout:Projection,primitives:Primitive[],opacity:number){
  if(opacity<=0)return 'none';
  const spheres=cover.spheres.map(s=>({...s,screen:layout.project(s.center),depth:dot(s.center,layout.direction)}));
  const geometry=obstacleOcclusionGeometry(primitives,layout,maskStorage);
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
  else{
    // Without WebGL, shade the cover at display density. The vector scene and
    // plots retain their full backing resolution. Offline stills use the full grid.
    const scale=layerFactory?S.cover_raster_scale:Math.min(S.cover_raster_scale,S.scene_transform[0]*Math.max(1,
      ctx.canvas.getBoundingClientRect().width*window.devicePixelRatio/theme.SLIDE.width));
    const image=cpuSurface(spheres,geometry,scale);
    ctx.drawImage(image.canvas,image.left,image.top,image.width,image.height);
  }
  ctx.restore();return backend;
}
