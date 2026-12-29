import {CornellFleetPlayback,fleetCues} from './cornell-fleet-model';
import {drawCornellFleet,cornellFleetAnnotations} from './cornell-fleet-renderer';
export function cornellFleetAnimation(slide:HTMLElement){
  const clock=new CornellFleetPlayback(),canvas=slide.querySelector<HTMLCanvasElement>('canvas')!,ctx=canvas.getContext('2d')!;
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-matching-label]'));
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf=0;
  function paint(){
    const f=clock.frame;ctx.setTransform(2,0,0,2,0,0);drawCornellFleet(ctx,f);
    const annotations=cornellFleetAnnotations(f.boxesVisible);
    for(const label of labels){const p=annotations[label.dataset.matchingLabel!];Object.assign(label.style,{left:`${p.x}px`,top:`${p.y}px`,transform:`translate(${p.align==='center'?'-50%':'0'},-50%)`,visibility:p.opacity?'visible':'hidden'});}
    slide.dataset.fleetCue=fleetCues[f.cue];slide.dataset.phase=f.phase;slide.dataset.solution=String(f.index);
    slide.dataset.physicalTime=f.time===null?'':String(f.time);slide.dataset.contacts=String(f.contactCount);
    slide.dataset.spatialContacts=String(f.sceneContacts.length);slide.dataset.collisionFree=String(f.collisionFree);
    slide.dataset.pull=f.transition?String(f.transition.amount):'';
    slide.dataset.playback=clock.playing?'playing':'held';
    slide.dataset.boxesVisible=String(f.boxesVisible);
    canvas.setAttribute('aria-label',`Three-robot SP teaching example. ${fleetCues[f.cue]}. ${f.cue===1?`Sequence step: ${f.phase}. `:''}${f.contactCount} contact${f.contactCount===1?'':'s'}. ${f.status}. ${f.time===null?'Display-only pulling transition between saved solutions; no physical flight.':`Physical time ${f.time.toFixed(3)} seconds, shared by robots and plot cursor.`} ${f.cue===0?'Only the active interaction is marked in the trajectory view.':''} ${f.violation?`Separation violation between robots ${f.activePair.map(i=>i+1).join(' and ')}.`:''} Reduction boxes ${f.boxesVisible?'visible':'hidden'}. ${clock.playing?'Playing.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  return {slide,
    start(){clock.enter(performance.now(),reduced());if(document.hidden)clock.pause(performance.now());schedule();},
    reset(){clock.select(0,performance.now());schedule();},
    hold(){clock.select(fleetCues.length-1,performance.now());schedule();},
    forward(){const action=clock.forward(performance.now());if(reduced()&&clock.playing)clock.select(clock.cue,performance.now());schedule();return action;},
    back(){const action=clock.back(performance.now());schedule();return action;},
    pause(){clock.pause(performance.now());schedule();},
    resume(){if(document.hidden)return;clock.resume(performance.now());schedule();},
  };
}
