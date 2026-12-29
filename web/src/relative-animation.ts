import {RelativePlayback,relativeStages,type RelativeFrame} from './relative-playback';
import {drawRelativeScene,relativeAnnotations} from './relative-renderer';
import {drawContactDistance} from './contact-renderer';
import {contactFrame} from './contact-playback';
import {CornellRelativePlayback,cornellRelativeStages} from './cornell-relative-playback';

export function relativeAnimation(slide:HTMLElement){
  const canvas=slide.querySelector<HTMLCanvasElement>('.relative-canvas')!,ctx=canvas.getContext('2d')!;
  const bridge=slide.querySelector<HTMLElement>('.relative-bridge')!;
  const plot=bridge.querySelector<HTMLCanvasElement>('.contact-distance')!.getContext('2d')!;
  plot.setTransform(2,0,0,2,0,0);drawContactDistance(plot,contactFrame(2));
  bridge.querySelector('.contact-method')!.textContent='Constrained encounter';
  bridge.querySelector('.scene-stage')!.textContent='✓ Collision-free';
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-relative-label]'));
  const encounter=slide.dataset.relativeSequence==='contact';
  const clock=encounter?new CornellRelativePlayback():new RelativePlayback();
  const stages=encounter?cornellRelativeStages:relativeStages;
  let raf=0,fromBarycentric=false;
  function paint(){
    const frame:RelativeFrame=clock.frame;
    // Keep the same relative path after setting aside its solved common motion.
    // Use one fixed frame for the centered representative, without the old plot.
    if(fromBarycentric){frame.bridge=0;frame.reframe=1;}
    ctx.setTransform(2,0,0,2,0,0);drawRelativeScene(ctx,frame);
    bridge.style.opacity=String(frame.bridge);bridge.style.visibility=frame.bridge?'visible':'hidden';
    const positions=relativeAnnotations(frame);
    for(const el of labels){
      const p=positions[el.dataset.relativeLabel!];
      el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;
      el.style.transform=`translate(${p.align==='middle'?'-50%':p.align==='end'?'-100%':'0'},-50%)`;
      el.style.opacity=String(p.opacity);el.style.visibility=p.opacity>0?'visible':'hidden';
    }
    slide.dataset.relativeStage=stages[clock.stage];
    slide.dataset.playback=clock.playing?'playing':'held';
    canvas.dataset.time=String(frame.time);canvas.dataset.rotation=String(frame.rotation);
    canvas.dataset.contactView=String(frame.contactView??0);
    canvas.dataset.actorOpacity=String(frame.actors);
    canvas.dataset.resetPhase=frame.resetPhase??'';
    const resetDescription=frame.resetPhase==='fade-out'?'The drones and their geometry fade out; the heading, frame and grid remain visible. ':frame.resetPhase==='blank'?'The drones reset while hidden; the heading, frame and grid remain visible. ':frame.resetPhase==='fade-in'?'The drones fade in at their starting positions; the heading, frame and grid remain visible. ':'';
    canvas.setAttribute('aria-label',`${stages[clock.stage]}. ${resetDescription}${encounter&&frame.actors?'Two drones at their archived positions. ':''}Relative position at physical time ${frame.time.toFixed(6)} seconds. ${frame.contact||('physicalContact' in frame&&frame.physicalContact)?'The saved contact is marked. ':''}${frame.contactView===1?'Camera looks orthogonally onto the contact plane. ':''}${frame.plane?'The fixed trajectory lies in a plane through the origin. ':''}${frame.rotation===1?'Camera faces the plane; the exclusion disk has radius R.':''}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    start(afterBarycentric=false){fromBarycentric=afterBarycentric;clock.enter(performance.now(),!reduced());schedule();},
    hold(){clock.select(encounter?2:4,performance.now());schedule();},
    reset(){clock.reset();schedule();},
    forward(){const action=clock.forward(performance.now());if(reduced()&&clock.playing)clock.select(encounter&&clock.stage===1?2:clock.stage,performance.now());schedule();return action;},
    back(){const action=clock.back(performance.now());schedule();return action;},
    pause(){clock.pause(performance.now());schedule();},
    resume(){if(clock instanceof CornellRelativePlayback){clock.resume(performance.now());schedule();}},
  };
}
