import {SCPPlayback,stages,finalStage} from './scp-model';
import {drawSCP} from './scp-renderer';
import theme from '../generated/theme.json';
import {setProblemStage} from './problem-state';
/** Bottom-left frame label: the presenter stage. Convergence means negligible nodal
 * change; the archived solve still violates R slightly between nodes. */
export function stageLabel(stage:string){
  if(stage==='collision')return {symbol:'×',text:'Colliding',state:'collision'};
  if(stage==='settled')return {symbol:'✓',text:'Converged',state:'converged'};
  const iteration=stage.match(/^iteration-(\d+)$/);
  return {symbol:'',text:iteration?`Iteration ${iteration[1]}`:stage[0].toUpperCase()+stage.slice(1),state:'progress'};
}
export function scpAnimation(slide:HTMLElement,sceneCanvas?:HTMLCanvasElement){
  const canvas=sceneCanvas??slide.querySelector<HTMLCanvasElement>('.scp-canvas')!;
  const ctx=canvas.getContext('2d')!;
  const frame=canvas.closest<HTMLElement>('.scene-frame');
  function setLabels(stage:number){
    if(!frame)return;
    const label=stageLabel(stages[stage]),element=frame.querySelector<HTMLElement>('.scene-stage')!;
    frame.dataset.scene=stage>0?'scp':'encounter';
    element.dataset.state=label.state;
    element.querySelector('.stage-symbol')!.textContent=label.symbol;
    element.querySelector('.stage-text')!.textContent=label.text;
  }
  canvas.width=theme.SLIDE.width*2;canvas.height=theme.SLIDE.height*2;
  const clock=new SCPPlayback();let raf=0;
  function paint(){
    setProblemStage(slide,clock.stage);
    setLabels(clock.stage);
    ctx.setTransform(2,0,0,2,0,0);
    drawSCP(ctx,clock.frame);
    slide.dataset.scpActive=String(clock.stage>0);
    slide.dataset.scpStage=String(clock.stage);
    slide.dataset.scpCue=clock.stage>=2?'linearize':stages[clock.stage];
    slide.dataset.scpPhase=stages[clock.stage];
    slide.dataset.scpIteration=String(clock.frame.iteration);
    slide.dataset.transition=String(clock.frame.transition);
    slide.dataset.playback=clock.playing?'playing':'held';
    canvas.setAttribute('aria-label',`Sequential convex programming: ${stages[clock.stage]}. Iteration ${clock.frame.settledIteration??'visual transition'}. ${clock.playing?'Playing.':'Held.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  paint();
  return {
    get active(){return clock.stage>0;},
    hold(){clock.select(finalStage,performance.now(),false);schedule();},
    forward(){const action=clock.forward(performance.now());schedule();return action;},
    back(){const action=clock.back(performance.now());schedule();return action;},
    pause(){clock.pause(performance.now());schedule();},
    reset(stage=0){cancelAnimationFrame(raf);clock.select(stage,performance.now(),false);paint();},
  };
}
