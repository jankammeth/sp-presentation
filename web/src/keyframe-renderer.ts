/** Time-separated endpoint configurations joined by the exact archived cubics.
 * The affine state/time projection is an explanatory diagram, not a physical
 * camera view or a clearance plot. Projection crossings do not imply collisions.
 */
import theme from '../generated/theme.json';
import {WebsiteDrawing,type Vec} from '../vendor/website-drawing';
import {keyframeScene,keyframePaths,position} from './keyframe-model';
const F=theme.FLEET_INTRO;
export function projectKeyframe(point:Vec,time:number,F=theme.FLEET_INTRO){
  return {x:F.initial_x+(F.final_x-F.initial_x)*time/keyframeScene.duration+F.project_x[0]*point[0]+F.project_x[1]*point[1],
    y:F.diagram_y+F.project_y[0]*point[0]+F.project_y[1]*point[1]+F.project_y[2]*point[2]};
}
const projectPaths=(layout=F)=>keyframePaths.map(segments=>segments.map(({points,times})=>points.map((p,j)=>projectKeyframe(p,times[j],layout))));
/** SVG and Canvas share the same exact control points; only the ink is revealed. */
export function keyframeSVGPath(robot:number,F=theme.FLEET_INTRO){
  return projectPaths(F)[robot].map(([a,b,c,d],k)=>`${k?'':`M ${a.x} ${a.y} `}C ${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`).join(' ');
}
export function keyframeAxisPath(F=theme.FLEET_INTRO){
  const middle=(F.initial_x+F.final_x)/2,y=F.axis_y;
  return `M ${F.initial_x} ${y} H ${middle-F.axis_label_gap/2} M ${middle+F.axis_label_gap/2} ${y} H ${F.final_x} `+
    [F.initial_x,F.final_x].map(x=>`M ${x} ${y-F.axis_tick} V ${y+F.axis_tick}`).join(' ');
}
export function drawKeyframeBackdrop(ctx:CanvasRenderingContext2D,F=theme.FLEET_INTRO){
  ctx.save();ctx.fillStyle=theme.BACKGROUND;ctx.fillRect(0,0,theme.SLIDE.width,theme.SLIDE.height);
  for(const [x,tint] of [[F.initial_x,F.keyframe_tint],[F.final_x,F.final_keyframe_tint]]){
    ctx.beginPath();ctx.ellipse(x,F.diagram_y,F.keyframe_radius_x,F.keyframe_radius_y,0,0,2*Math.PI);
    ctx.fillStyle=theme.ROBOT_COLORS[0];ctx.globalAlpha=tint;ctx.fill();
  }
  ctx.restore();
}
export function drawKeyframeRobots(ctx:CanvasRenderingContext2D,mode:'neutral'|'highlight'|'all'='all',F=theme.FLEET_INTRO){
  ctx.save();
  for(const time of [0,keyframeScene.duration])for(const [i,robot] of keyframeScene.robots.entries()){
    if(mode==='highlight'&&i!==F.highlight_robot)continue;
    const p=projectKeyframe(position(robot,time),time,F);
    // Reuse the actual website geometry, oriented as an endpoint robot glyph.
    const d=new WebsiteDrawing(ctx);d.width=0;d.height=0;d.center=[0,0,0];d.lift=0;
    d.scale=F.drone_scale;d.frameOffset=[p.x,p.y];d.azimuth=-.62;d.elevation=.55;
    d.drone([0,0,0],0,mode!=='neutral'&&i===F.highlight_robot?theme.ROBOT_COLORS[0]:theme.GRID,1,time);
  }
  ctx.restore();
}
/** Representative settled states: configurations, time, one path, fleet, constraints. */
export function drawKeyframeDiagram(ctx:CanvasRenderingContext2D,stage=3,F=theme.FLEET_INTRO){
  const projectedPaths=projectPaths(F);
  drawKeyframeBackdrop(ctx,F);
  ctx.save();
  const order=keyframeScene.robots.map((_,i)=>i).filter(i=>i!==F.highlight_robot).concat(F.highlight_robot);
  for(const i of order){
    const highlight=i===F.highlight_robot;
    if(stage<(highlight?2:3))continue;
    ctx.beginPath();
    projectedPaths[i].forEach(([a,b,c,d],k)=>{
      if(!k)ctx.moveTo(a.x,a.y);
      ctx.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
    });
    ctx.strokeStyle=highlight?theme.ROBOT_COLORS[0]:theme.GRID;
    ctx.globalAlpha=highlight?F.path_highlight_opacity:F.path_opacity;
    ctx.lineWidth=highlight?F.path_highlight_width:F.path_width;ctx.stroke();
  }
  ctx.restore();drawKeyframeRobots(ctx,stage>=2?'all':'neutral',F);
  if(stage>=1){
    ctx.save();ctx.strokeStyle=theme.MUTED;ctx.globalAlpha=F.axis_opacity;ctx.lineWidth=F.axis_width;
    const middle=(F.initial_x+F.final_x)/2;
    ctx.beginPath();ctx.moveTo(F.initial_x,F.axis_y);ctx.lineTo(middle-F.axis_label_gap/2,F.axis_y);
    ctx.moveTo(middle+F.axis_label_gap/2,F.axis_y);ctx.lineTo(F.final_x,F.axis_y);
    for(const x of [F.initial_x,F.final_x]){ctx.moveTo(x,F.axis_y-F.axis_tick);ctx.lineTo(x,F.axis_y+F.axis_tick);}
    ctx.stroke();ctx.restore();
  }
}
export function keyframeTrajectoryAnchor(F=theme.FLEET_INTRO){
  const time=F.label_time_fraction*keyframeScene.duration;
  return projectKeyframe(position(keyframeScene.robots[F.highlight_robot],time),time,F);
}
