import {layoutEquationCallouts} from './equation-callouts';

/** The right panel follows the same two cue boundaries as the shared canvas. */
export function setProblemStage(slide:HTMLElement,stage:number){
  const problem=slide.querySelector<HTMLElement>('.objective-problem');
  if(!problem)return;
  const mode=stage===0?'continuous':stage===1?'discrete':'linearized';
  if(problem.dataset.problemMode===mode)return;
  problem.dataset.problemMode=mode;
  const discrete=mode!=='continuous';
  problem.querySelector<HTMLElement>('.problem-time-label')!.textContent=discrete?'Discrete-time':'Continuous-time';
  problem.setAttribute('aria-label',`${discrete?'Discrete':'Continuous'}-time planning problem${mode==='linearized'?' with linearized collision constraints':''}`);
  problem.querySelector('.problem-grid')!.setAttribute('aria-hidden',String(!discrete));
  for(const panel of problem.querySelectorAll<HTMLElement>('[data-problem-variant]')){
    const active=panel.dataset.problemVariant===(discrete?'discrete':'continuous');
    panel.dataset.active=String(active);panel.setAttribute('aria-hidden',String(!active));
  }
  for(const constraint of problem.querySelectorAll<HTMLElement>('[data-collision-variant]')){
    const active=constraint.dataset.collisionVariant===mode;
    constraint.dataset.active=String(active);constraint.setAttribute('aria-hidden',String(!active));
  }
  layoutEquationCallouts();
}
