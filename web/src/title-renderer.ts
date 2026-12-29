import {WebsiteDrawing} from '../vendor/website-drawing';
import theme from '../generated/theme.json';
import {position,archive,startBounds,trailPieces} from './title-model';
const T=theme.TITLE_SLIDE,C=T.scene;
// The camera and clip follow the frame; frame_offset nudges the helix inside it.
const clip:[number,number,number,number]=[T.frame_left,T.frame_top,T.frame_width,T.frame_height];
const offset:[number,number]=[T.frame_left+T.frame_width/2-theme.SLIDE.width/2+C.frame_offset[0],
  T.frame_top+T.frame_height/2-theme.SLIDE.height/2+C.frame_offset[1]];
const padX=(startBounds.max[0]-startBounds.min[0])*C.grid_padding;
const padY=(startBounds.max[1]-startBounds.min[1])*C.grid_padding;
const grid={x0:startBounds.min[0]-padX,x1:startBounds.max[0]+padX,
  y0:startBounds.min[1]-padY,y1:startBounds.max[1]+padY};
const trailGroups:[number[],number[]]=[[],[]];
for(let i=0;i<archive.n;i+=C.trail_stride)trailGroups[archive.assignment[i]<archive.n/2?0:1].push(i);

function groundGrid(d:WebsiteDrawing){
  const {x0,x1,y0,y1}=grid,ctx=d.ctx;
  const corners:[number,number,number][]=[[x0,y0,0],[x1,y0,0],[x1,y1,0],[x0,y1,0],[x0,y0,0]];
  // A fixed world-xy plane supplies a stable height reference throughout the loop.
  // Draw it behind the archived flight using the same source camera projection.
  ctx.save();ctx.beginPath();
  corners.forEach((p,i)=>{const q=d.project(p);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});
  ctx.closePath();ctx.fillStyle=theme.GRID;ctx.globalAlpha=C.grid_fill_opacity;ctx.fill();
  for(let x=Math.ceil(x0/C.grid_step)*C.grid_step;x<x1;x+=C.grid_step){
    d.line([[x,y0,0],[x,y1,0]],theme.GRID,C.grid_opacity,C.grid_width);
  }
  for(let y=Math.ceil(y0/C.grid_step)*C.grid_step;y<y1;y+=C.grid_step){
    d.line([[x0,y,0],[x1,y,0]],theme.GRID,C.grid_opacity,C.grid_width);
  }
  d.line(corners,theme.GRID,C.grid_outline_opacity,C.grid_outline_width);
  ctx.restore();
}

export function drawScene(ctx:any,t:number,sprites:any[],history?:number[]){
  const d=new WebsiteDrawing(ctx); d.width=theme.SLIDE.width;d.height=theme.SLIDE.height;
  d.center=C.center as [number,number,number];d.scale=C.scale;d.frameOffset=offset;
  // Source camera defaults: azimuth -0.62, elevation 0.55.
  const points=Array.from({length:archive.n},(_,i)=>{
    const p=position(i,t);return {i,p,q:d.project(p)};
  }).sort((a,b)=>a.q.depth-b.q.depth);
  ctx.clearRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  ctx.save();ctx.beginPath();ctx.rect(...clip);ctx.clip();
  groundGrid(d);
  // A small, fixed subset of true trails gives depth without covering the cover.
  const times=history??Array.from({length:C.trail_samples},(_,k)=>Math.max(0,t-C.trail_seconds)+Math.min(t,C.trail_seconds)*k/(C.trail_samples-1));
  // Batch equal-age pieces by color. Oldest ink is fully transparent; the newest
  // reaches the chosen trail opacity. History stays chronological on the return leg.
  ctx.save();ctx.lineWidth=C.trail_width;ctx.lineCap='butt';
  for(let k=1;k<times.length;k++){
    ctx.globalAlpha=C.trail_opacity*Math.pow((k-1)/(times.length-2),C.trail_fade_power);
    if(ctx.globalAlpha===0||times[k-1]===times[k])continue;
    for(let group=0;group<trailGroups.length;group++){
      ctx.beginPath();ctx.strokeStyle=theme.ROBOT_COLORS[group];
      for(const i of trailGroups[group])for(const piece of trailPieces(i,times[k-1],times[k])){
        const [a,b,c,e]=piece.map(p=>d.project(p));
        ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
  points.forEach(({i,q})=>{
    const depth=Math.max(0,Math.min(1,(q.depth+C.depth_offset)/C.depth_range));
    ctx.globalAlpha=C.opacity_min+C.opacity_range*depth;
    const size=C.size_min+depth*C.size_range;
    ctx.drawImage(sprites[archive.assignment[i]<archive.n/2?0:1],q.x-size/2,q.y-size/2,size,size);
  });
  ctx.globalAlpha=1;ctx.restore();
}
export function sprite(canvas:any,color:string){
  canvas.width=C.sprite_size;canvas.height=C.sprite_size;
  const d=new WebsiteDrawing(canvas.getContext('2d'));
  d.width=C.sprite_size;d.height=C.sprite_size;d.center=[0,0,0];d.scale=C.sprite_scale;
  d.drone([0,0,0],0,color,1,0);
  // Preserve the original mesh silhouette; strengthen its fleet color at this scale.
  const ctx=canvas.getContext('2d');ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=C.sprite_tint;
  ctx.fillStyle=color;ctx.fillRect(0,0,C.sprite_size,C.sprite_size);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  return canvas;
}
export {theme};
