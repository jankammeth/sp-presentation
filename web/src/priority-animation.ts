import {PriorityPlayback,priorityCues} from './priority-playback';
import {drawPriority} from './priority-renderer';
import scalingMath from '../generated/contact-scaling-labels.json';
export function priorityAnimation(slide:HTMLElement){
  const clock=new PriorityPlayback(),canvas=slide.querySelector<HTMLCanvasElement>('canvas')!,ctx=canvas.getContext('2d')!;let raf=0;
  const labels:Record<string,HTMLImageElement>={};
  function paint(){
    const f=clock.frame;ctx.setTransform(2,0,0,2,0,0);drawPriority(ctx,f,labels);
    slide.dataset.priorityCue=priorityCues[f.cue];slide.dataset.priorityRank=String(f.rank+1);slide.dataset.priorityStep=String(f.step);slide.dataset.physicalTime=f.time===null?'':String(f.time);slide.dataset.playback=clock.playing?'playing':'held';slide.dataset.priorityCommitted=String(f.committed);
    const sceneLabel=f.flight?`All six saved trajectories execute together. Physical time ${f.time!.toFixed(3)} seconds.`:`Planning robot ${f.rank+1} of 6, saved iterate ${f.step}. Earlier trajectories remain fixed. ${f.committed?'Current trajectory committed.':'Current robot is being solved.'} No physical flight clock during planning.`;
    canvas.setAttribute('aria-label',`${sceneLabel} The prioritized SCI and SCP total-runtime plot shows medians, interquartile ranges and central 95 percent ranges across each method's successful runs. ${clock.playing?'Playing automatically.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  paint();
  void Promise.all(Object.entries(scalingMath).map(async([id,label])=>{
    const image=new Image();image.src=label.uri;await image.decode();labels[id]=image;
  })).then(()=>paint());
  return {slide,
    start(){clock.enter(performance.now(),window.matchMedia('(prefers-reduced-motion: reduce)').matches);if(document.hidden)clock.pause(performance.now());schedule();},reset(){cancelAnimationFrame(raf);clock.select(0,performance.now());},
    hold(){clock.select(4,performance.now());schedule();},
    forward(){const result=clock.forward(performance.now());schedule();return result;},
    back(){const result=clock.back(performance.now());schedule();return result;},
    pause(){clock.pause(performance.now());schedule();},resume(){if(document.hidden)return;clock.resume(performance.now());schedule();},
  };
}
