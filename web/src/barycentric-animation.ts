import {BarycentricPlayback,barycentricStages} from './barycentric-playback';
import {drawBarycentricScene,barycentricAnnotations,barycentricMathColors} from './barycentric-renderer';
export function barycentricAnimation(slide:HTMLElement){
  const canvas=slide.querySelector<HTMLCanvasElement>('canvas')!,ctx=canvas.getContext('2d')!;
  const labels=Array.from(slide.querySelectorAll<HTMLElement>('[data-barycentric-label]'));
  const colourGroups=labels.flatMap(el=>Array.from(el.querySelectorAll<SVGElement>('g[class^="barycentric-term-"]')).map(group=>({
    group,key:el.dataset.barycentricLabel!,role:group.getAttribute('class')!.replace('barycentric-term-',''),
  })));
  const clock=new BarycentricPlayback();let raf=0;
  function paint(){
    const f=clock.frame;ctx.setTransform(2,0,0,2,0,0);drawBarycentricScene(ctx,f);
    const positions=barycentricAnnotations(f);
    for(const el of labels){
      const p=positions[el.dataset.barycentricLabel!];
      el.style.left=`${p.x}px`;el.style.top=`${p.y}px`;el.style.opacity=String(p.opacity);
      el.style.visibility=p.opacity?'visible':'hidden';el.style.transform=`translate(${p.align==='middle'?'-50%':'0'},-50%)`;
      el.style.color=p.color??'';
    }
    for(const {group,key,role} of colourGroups)group.style.fill=barycentricMathColors(f,key)[role]??'currentColor';
    slide.dataset.barycentricStage=barycentricStages[clock.stage];slide.dataset.playback=clock.playing?'playing':'held';
    slide.dataset.barycentricCost=clock.costVisible?'visible':'hidden';
    canvas.dataset.time=String(f.time);canvas.dataset.active=String(f.active);
    canvas.setAttribute('aria-label',`${barycentricStages[clock.stage]}. Two robots. Physical time ${f.time.toFixed(6)} seconds.${f.active>=0?` Reconstructing x${f.active+1}=b${f.active===0?'+':'-'}r/2: the dotted yellow barycenter and dotted green signed half-vector locate the blue robot at this same time. The compact reconstruction identity remains on the right.`:''}${f.orthogonal>0?' The orthogonal cost splits into barycenter and relative acceleration terms, subject to the adjacent collision constraint on r alone.':''}`);
  }
  function tick(now:number){clock.update(now);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  function schedule(){cancelAnimationFrame(raf);paint();if(clock.playing)raf=requestAnimationFrame(tick);}
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    start(){const now=performance.now();clock.enter(now);if(reduced())clock.finish(now);schedule();},
    hold(){clock.select(barycentricStages.length-1,performance.now());schedule();},
    reset(){clock.reset();schedule();},
    forward(){const action=clock.forward(performance.now());if(reduced()&&clock.playing)clock.finish(performance.now());schedule();return action;},
    back(){const action=clock.back(performance.now());schedule();return action;},
    pause(){clock.pause(performance.now());schedule();},
    resume(){clock.resume(performance.now());if(reduced()&&clock.playing)clock.finish(performance.now());schedule();},
  };
}
