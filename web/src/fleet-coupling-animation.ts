import {CouplingPlayback,couplingStages} from './fleet-coupling-playback';
import {couplingAt} from './fleet-coupling-model';
import {drawCoupling} from './fleet-coupling-renderer';
import {matchingAnnotations} from './matching-renderer';
export function fleetCouplingAnimation(slide:HTMLElement){
  const clock=new CouplingPlayback(),canvas=slide.querySelector<HTMLCanvasElement>('.sci-canvas')!,ctx=canvas.getContext('2d')!;
  const positions=matchingAnnotations(),labels=slide.querySelectorAll<HTMLElement>('[data-matching-label]');
  for(const el of labels){
    const p=positions[el.dataset.matchingLabel!]!;
    el.style.visibility='hidden';el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;
    el.style.transform=p.align==='center'?'translate(-50%, -50%)':'translateY(-50%)';el.style.textAlign=p.align;
  }
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;let raf=0;
  function paint(){
    const f=clock.frame,view=couplingAt(f.time);ctx.setTransform(2,0,0,2,0,0);drawCoupling(ctx,f);
    for(const el of labels)el.style.visibility=f.reduction?'visible':'hidden';
    slide.dataset.reduction=f.reduction?'visible':'hidden';
    slide.dataset.sciStage=couplingStages[f.stage];slide.dataset.playback=clock.playing?'playing':'held';slide.dataset.physicalTime=String(f.time);
    slide.dataset.contacts=String(view.contacts.length);slide.dataset.activePair=view.active?.pair.map(i=>i+1).join('-')??'';
    canvas.setAttribute('aria-label',`Five robots, one joint trajectory solution. ${view.contacts.length} pairwise interactions shown so far.${view.active?` Robots ${view.active.pair.map(i=>i+1).join(' and ')} are at contact.`:''}${f.reduction?' Two boxes below the interaction graph reduce infinite-dimensional trajectory optimization to a finite equation system F(c)=0 for a given contact pattern.':''} ${clock.playing?'Playing.':'Presenter hold.'}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  paint();
  return {slide,
    start(){clock.enter(performance.now(),reduced());if(document.hidden)clock.pause(performance.now());schedule();},
    reset(){cancelAnimationFrame(raf);clock.select(0,performance.now());paint();},
    hold(){clock.hold(performance.now());schedule();},
    forward(){const result=clock.forward(performance.now());if(reduced()&&clock.playing)clock.select(clock.stage,performance.now());schedule();return result;},
    back(){const result=clock.back(performance.now());schedule();return result;},
    pause(){clock.pause(performance.now());schedule();},
    resume(){if(document.hidden)return;clock.resume(performance.now());schedule();},
  };
}
