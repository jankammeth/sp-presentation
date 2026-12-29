import theme from '../generated/theme.json';
import {keyframeScene} from './keyframe-model';
import {drawKeyframeBackdrop,drawKeyframeRobots,keyframeSVGPath,keyframeAxisPath,keyframeTrajectoryAnchor} from './keyframe-renderer';

/** Fixed endpoint geometry; native Reveal fragments introduce the time axis and paths. */
export function drawFleetKeyframes(slide:HTMLElement,F=theme.FLEET_INTRO){
  function canvasContext(selector:string){
    const canvas=slide.querySelector<HTMLCanvasElement>(selector)!;
    canvas.width=theme.SLIDE.width*F.pixel_ratio;canvas.height=theme.SLIDE.height*F.pixel_ratio;
    const ctx=canvas.getContext('2d')!;ctx.setTransform(F.pixel_ratio,0,0,F.pixel_ratio,0,0);
    return ctx;
  }
  drawKeyframeBackdrop(canvasContext('.fleet-backdrop'),F);
  drawKeyframeRobots(canvasContext('.fleet-robots'),'neutral',F);
  drawKeyframeRobots(canvasContext('.fleet-highlight-drones'),'highlight',F);
  for(const [i] of keyframeScene.robots.entries()){
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',keyframeSVGPath(i,F));path.setAttribute('pathLength','1');
    slide.querySelector(i===F.highlight_robot?'.fleet-single-path':'.fleet-other-paths')!.append(path);
  }
  slide.querySelector('.fleet-axis path')!.setAttribute('d',keyframeAxisPath(F));
  const anchor=keyframeTrajectoryAnchor(F),leader=slide.querySelector<SVGPathElement>('.fleet-trajectory-leader')!;
  leader.setAttribute('d',`M ${F.robot_label_left+F.robot_label_width/2} ${F.robot_label_top+F.robot_label_height} L ${anchor.x} ${anchor.y}`);
}
