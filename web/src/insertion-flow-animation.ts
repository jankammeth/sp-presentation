import {InsertionFlowPlayback,insertionCues} from './insertion-flow-playback';
import {drawInsertionFlow,insertionFlowAnnotations} from './insertion-flow-renderer';
export function insertionFlowAnimation(slide:HTMLElement){
  const clock=new InsertionFlowPlayback(),canvas=slide.querySelector<HTMLCanvasElement>('canvas')!,ctx=canvas.getContext('2d')!;
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-insertion-label]'));let raf=0;
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(){
    const f=clock.frame;ctx.setTransform(2,0,0,2,0,0);drawInsertionFlow(ctx,f);
    const positions=insertionFlowAnnotations(f);
    for(const el of labels){const p=positions[el.dataset.insertionLabel!]!;el.style.visibility=p.opacity?'visible':'hidden';el.style.opacity=String(p.opacity);el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;el.style.transform='translate(-50%,-50%)';}
    slide.dataset.insertionCue=insertionCues[f.cue];slide.dataset.sciStage=insertionCues[f.cue];slide.dataset.phase=f.phase;slide.dataset.playback=clock.playing?'playing':'held';
    slide.dataset.physicalTime=f.view.time===null?'':String(f.view.time);slide.dataset.solution=String(f.view.index);slide.dataset.contacts=String(f.count);slide.dataset.accepted=String(f.accepted);
    canvas.setAttribute('aria-label',`Sequential Contact Insertion (SCI). ${insertionCues[f.cue]}. ${f.heading}. ${f.status}. ${f.count} contact blocks. ${f.phase==='solve'?'Joint root solve; paths pull apart in a visual transition between archived solutions. Intermediate drawings are not solver iterates. No physical flight.':`${f.flight?'Physical playback':'Static collision inspection'}. Physical time ${f.view.time!.toFixed(3)} seconds.`} ${f.violation?`Collision between robots ${f.view.state.minimum.pair.map(i=>i+1).join(' and ')}.`:''} ${f.accepted?'Continuous separation accepted. ':''}${clock.playing?'Playing.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  paint();
  return {slide,
    start(){clock.enter(performance.now(),reduced());if(document.hidden)clock.pause(performance.now());schedule();},
    reset(){cancelAnimationFrame(raf);clock.select(0,performance.now());},
    hold(){clock.select(insertionCues.length-1,performance.now());schedule();},
    forward(){const result=clock.forward(performance.now());if(reduced()&&clock.playing)clock.select(clock.cue,performance.now());schedule();return result;},
    back(){const result=clock.back(performance.now());schedule();return result;},
    pause(){clock.pause(performance.now());schedule();},
    resume(){if(document.hidden)return;clock.resume(performance.now());schedule();},
  };
}
