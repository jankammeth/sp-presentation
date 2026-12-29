/** Shared frame drawing using the snapshotted website's original primitives. */
import theme from '../generated/theme.json';
import {WebsiteDrawing, type Vec} from '../vendor/website-drawing';
import {scene, position, bezierSegments, add} from './model';

export const STILL_TIME = 3;

type StillOptions = {time?:number; elevation?:number; horizontalSpan?:number; separationGuide?:boolean;
  free?:boolean; camera?:number; emphasis?:number; pathsOnly?:boolean; gridOnly?:boolean; distanceGuide?:boolean; actorsOnly?:boolean;
  background?:boolean; grid?:boolean};
export function drawTemplateStill(ctx: CanvasRenderingContext2D, width: number, height: number, options:StillOptions={}) {
  const time=options.time??STILL_TIME;
  const robots=options.free?scene.free!:scene.robots;
  const camera=options.camera??0, emphasis=options.emphasis??0;
  // Two slide pixels per website logical pixel preserves the original fine strokes.
  ctx.save();
  ctx.scale(2, 2);
  const w = width / 2, h = height / 2;
  if(!options.actorsOnly&&options.background!==false){ctx.fillStyle = theme.BACKGROUND;ctx.fillRect(0, 0, w, h);}
  const d = new WebsiteDrawing(ctx);
  d.width = w; d.height = h;
  d.azimuth = -.62; d.elevation = options.elevation??.55;
  d.center = [0, 0, .65]; d.lift = .6;
  // Keep the close view; the active encounter draws beyond this logical viewport.
  // The same camera scale applies to every object, preserving physical proportions.
  d.scale = (w - 2 * theme.STILL_VIEW.inset) / (options.horizontalSpan??theme.STILL_VIEW.horizontal_span);
  d.frameOffset = [0, -h * .03];
  if(!options.actorsOnly&&options.grid!==false){
    for (let x = -2.3; x <= 2.301; x += .5) {
      d.line([[x,-2.3,0],[x,2.3,0]], theme.GRID, .16, .5);
      d.line([[-2.3,x,0],[2.3,x,0]], theme.GRID, .16, .5);
    }
    d.line([[-2.3,-2.3,0],[2.3,-2.3,0],[2.3,2.3,0],[-2.3,2.3,0],[-2.3,-2.3,0]], theme.GRID, .23, .7);
  }
  if(options.gridOnly){ctx.restore();return [];}
  const path = (robot:typeof scene.robots[number], color:string, end:number, alpha:number, lineWidth:number) => {
    ctx.beginPath();
    bezierSegments(robot,end).forEach((part,i) => {
      const [a,b,c,e] = part.map(p => d.project(add(p,[0,0,.6])));
      if (!i) ctx.moveTo(a.x,a.y);
      ctx.bezierCurveTo(b.x,b.y,c.x,c.y,e.x,e.y);
    });
    ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=lineWidth;ctx.stroke();ctx.globalAlpha=1;
  };
  if(!options.actorsOnly)robots.forEach((robot,i) => {
    const color=theme.ROBOT_COLORS[i];
    path(robot,color,scene.duration,.28,1);
    if(!options.pathsOnly)path(robot,color,time,.85,1.65);
    for (const time of [0,scene.duration]) {
      const p=d.project(add(position(robot,time),[0,0,.6]));
      ctx.beginPath();ctx.arc(p.x,p.y,2.5,0,Math.PI*2);
      ctx.fillStyle=theme.BACKGROUND;ctx.strokeStyle=color;ctx.lineWidth=.8;ctx.fill();ctx.stroke();
    }
  });
  if(options.pathsOnly){ctx.restore();return [];}
  const points=robots.map(robot=>position(robot,time));
  points.forEach((point,i) => {
    const p=add(point,[0,0,.6]),ground:Vec=[p[0],p[1],0],color=theme.ROBOT_COLORS[i];
    d.ring(ground,.21,theme.GRID,.12);
    d.line([ground,p],theme.GRID,.3,.6,[2,4]);
    const alpha=.26+.22*emphasis;
    d.ring(p,scene.separation/2,color,alpha);
    d.ring(p,scene.separation/2,color,alpha*.65*(1-camera),'xz',false);
    d.ring(p,scene.separation/2,color,alpha*.45*(1-camera),'yz',false);
  });
  if(options.free&&emphasis>.01)d.collisionOverlap(points,scene.separation/2,emphasis);
  if(options.distanceGuide){
    const guide=theme.CONTACT_REPLAY;
    // Drawing runs at half slide scale. Endpoints are the actual robot centers.
    d.line(points.map(p=>add(p,[0,0,.6])),guide.curve_color,1,
      guide.guide_width/2,guide.guide_dash.map(value=>value/2));
  }
  let labels:{x:number;y:number}[]=[];
  if(options.separationGuide){
    const [a,b]=points.map(p=>d.project(add(p,[0,0,.6])));
    const length=Math.hypot(b.x-a.x,b.y-a.y), ux=(b.x-a.x)/length, uy=(b.y-a.y)/length;
    const nx=-uy, ny=ux, radius=scene.separation*d.scale/2, offset=radius+18;
    const aa={x:a.x+nx*offset,y:a.y+ny*offset}, bb={x:b.x+nx*offset,y:b.y+ny*offset};
    ctx.save();ctx.strokeStyle=theme.SAFE;ctx.lineWidth=.7;
    ctx.globalAlpha=.6;ctx.setLineDash([2,3]);ctx.beginPath();
    for(const p of [a,b]){ctx.moveTo(p.x+nx*12,p.y+ny*12);ctx.lineTo(p.x+nx*(offset+4),p.y+ny*(offset+4));}
    ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=.9;ctx.beginPath();
    ctx.moveTo(aa.x,aa.y);ctx.lineTo(bb.x,bb.y);
    for(const p of [aa,bb]){ctx.moveTo(p.x-nx*4,p.y-ny*4);ctx.lineTo(p.x+nx*4,p.y+ny*4);}
    ctx.stroke();ctx.restore();
    // Positions are slide pixels, shared by the Canvas guides and TeX labels.
    labels=[{x:2*(a.x-ux*(radius+15)),y:2*(a.y-uy*(radius+15))},
      {x:2*(b.x+ux*(radius+15)),y:2*(b.y+uy*(radius+15))},
      {x:aa.x+bb.x+nx*26,y:aa.y+bb.y+ny*26}];
  }
  points.map((p,i)=>({p:add(p,[0,0,.6]),i})).sort((a,b)=>d.project(a.p).depth-d.project(b.p).depth).forEach(({p,i}) => {
    const a=position(robots[i],time-.03),b=position(robots[i],time+.03);
    d.drone(p,Math.atan2(b[1]-a[1],b[0]-a[0]),theme.ROBOT_COLORS[i],.85,time);
  });
  ctx.restore();
  return labels;
}

/** Keep the original scene scale and center, without a rectangular scene crop. */
export function drawEncounterFrame(ctx:CanvasRenderingContext2D,frame:StillOptions={}){
  const S=theme.SCP;
  ctx.save();ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  ctx.translate(S.scene_left,S.scene_top);
  drawTemplateStill(ctx,S.scene_width,S.scene_height,{...frame,free:true,
    elevation:.55+(Math.PI/2-.55)*(frame.camera??0),horizontalSpan:theme.COLLISION_VIEW.horizontal_span});
  ctx.restore();
}
