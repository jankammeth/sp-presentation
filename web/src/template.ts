import Reveal from 'reveal.js';
import {presenterPlugin} from './presenter';
import theme from '../generated/theme.json';
import {layoutEquationCallouts} from './equation-callouts';
import {objectiveEncounter} from './objective-encounter';
import {trackingAnimation} from './tracking-animation';
import {scpAnimation} from './scp-animation';
import {objectiveCues} from './objective-content.mjs';
import {drawSCP} from './scp-renderer';
import {scpFrame,finalStage} from './scp-model';
import {contactAnimation} from './contact-animation';
import {contactCasesAnimation} from './contact-cases-animation';
import {drawFleetKeyframes} from './fleet-keyframes';
import {relativeAnimation} from './relative-animation';
import {barycentricAnimation} from './barycentric-animation';
import {roadmapAnimation} from './roadmap-animation';
import {normalizationAnimation} from './normalization-animation';
import {titleAnimation} from './title-animation';
import {theoryAnimation} from './theory-animation';
import {sciAnimation} from './sci-animation';
import {priorityAnimation} from './priority-animation';
import {obstacleAnimation} from './obstacle-animation';
import {boundsAnimation} from './bounds-animation';
import {finaleAnimation} from './finale-animation';
import {cornellPhaseAnimation} from './cornell-phase-animation';
import {cornellFleetAnimation} from './cornell-fleet-animation';

const covers=Array.from(document.querySelectorAll<HTMLElement>('.title-slide'))
  .map(slide=>({slide,animation:titleAnimation(slide)}));
function syncCoverEntry(){
  for(const cover of covers){
    if(deck.getCurrentSlide()===cover.slide)cover.animation.start();else cover.animation.pause();
  }
}

const roadmapSlide=document.querySelector<HTMLElement>('.roadmap-slide');
const roadmap=roadmapSlide?roadmapAnimation(roadmapSlide):null;

const fleetSlide=document.querySelector<HTMLElement>('.fleet-slide');
if(fleetSlide)drawFleetKeyframes(fleetSlide,fleetSlide.classList.contains('cornell-setup')
  ? {...theme.FLEET_INTRO,...theme.CORNELL_SETUP.keyframes}:theme.FLEET_INTRO);

// Cornell's opening diagram runs on entry, then waits for the problem reveal.
let cornellSetupTimer=0,cornellSetupPending=false;
function stopCornellSetup(){clearTimeout(cornellSetupTimer);cornellSetupPending=false;}
function resumeCornellSetup(){
  clearTimeout(cornellSetupTimer);
  if(!cornellSetupPending||deck.isPaused()||document.hidden)return;
  const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:theme.FLEET_INTRO.reveal_seconds*1000;
  cornellSetupTimer=window.setTimeout(()=>{
    cornellSetupPending=false;
    if(deck.getCurrentSlide()===fleetSlide&&(deck.getIndices().f??-1)===0)deck.nextFragment();
  },delay);
}
function syncCornellSetupEntry(){
  stopCornellSetup();
  if(!fleetSlide?.classList.contains('cornell-setup')||deck.getCurrentSlide()!==fleetSlide)return;
  if((deck.getIndices().f??-1)<0){
    void fleetSlide.offsetWidth;
    deck.nextFragment();
  }
  cornellSetupPending=deck.getIndices().f===0;
  resumeCornellSetup();
}

const encounterSlide=document.querySelector<HTMLElement>('.encounter-slide');
const encounter=encounterSlide?objectiveEncounter(encounterSlide):null;
// Separate navigation stops retain the same archived collision pose and framing.
const planningSCPSlide=document.querySelector<HTMLElement>('.planning-scp-slide');
const planningSCP=planningSCPSlide?scpAnimation(planningSCPSlide,planningSCPSlide.querySelector<HTMLCanvasElement>('.collision-scene canvas')!):null;
const pipeline=document.querySelector<HTMLElement>('.pipeline-slide');
const tracking=pipeline?trackingAnimation(pipeline):null;
const scpSlide=document.querySelector<HTMLElement>('.scp-slide');
const scp=scpSlide?scpAnimation(scpSlide):null;
const results=document.querySelector<HTMLElement>('.results-slide');
const contactSlide=document.querySelector<HTMLElement>('.contact-slide');
const contact=contactSlide?contactAnimation(contactSlide):null;
const contactCasesSlide=document.querySelector<HTMLElement>('.contact-cases-slide');
const barycentricSlide=document.querySelector<HTMLElement>('.barycentric-slide');
const barycentric=barycentricSlide?barycentricAnimation(barycentricSlide):null;
const relativeSlide=document.querySelector<HTMLElement>('.relative-slide');
const relativeView=relativeSlide?relativeAnimation(relativeSlide):null;
const normalizationSlide=document.querySelector<HTMLElement>('.normalization-slide');
const normalization=normalizationSlide?normalizationAnimation(normalizationSlide):null;
const theoryViews=[...Array.from(document.querySelectorAll<HTMLElement>('.contact-cases-slide')).map(contactCasesAnimation),
  ...Array.from(document.querySelectorAll<HTMLElement>('.theory-slide')).map(theoryAnimation),
  ...Array.from(document.querySelectorAll<HTMLElement>('.sci-slide')).map(sciAnimation),
  ...Array.from(document.querySelectorAll<HTMLElement>('.finale-slide')).map(finaleAnimation),
  ...Array.from(document.querySelectorAll<HTMLElement>('.bounds-slide')).map(boundsAnimation),
  ...Array.from(document.querySelectorAll<HTMLElement>('.obstacle-slide')).map(obstacleAnimation),
  ...Array.from(document.querySelectorAll<HTMLElement>('.priority-slide')).map(priorityAnimation),
  ...Array.from(document.querySelectorAll<HTMLElement>('.cornell-phase-slide')).map(cornellPhaseAnimation),
  ...Array.from(document.querySelectorAll<HTMLElement>('.cornell-fleet-slide')).map(cornellFleetAnimation)];
function syncTheoryEntry(previousSlide?:HTMLElement){
  for(const view of theoryViews){
    if(deck.getCurrentSlide()===view.slide){
      const slides=deck.getSlides();
      if(previousSlide&&slides.indexOf(previousSlide)>slides.indexOf(view.slide)&&!view.slide.classList.contains('obstacle-slide'))view.hold();else view.start();
    }else view.reset();
  }
}
if(results){
  const ctx=results.querySelector<HTMLCanvasElement>('.results-trajectories')!.getContext('2d')!;
  ctx.setTransform(2,0,0,2,0,0);drawSCP(ctx,scpFrame(finalStage));
}
function advance(){
  stopCornellSetup();
  const theory=theoryViews.find(view=>view.slide===deck.getCurrentSlide());
  if(theory&&theory.forward()==='hold')return;
  if(deck.getCurrentSlide()===normalizationSlide&&normalization!.forward()==='hold')return;
  if(deck.getCurrentSlide()===roadmapSlide&&roadmap!.forward()==='hold')return;
  if(deck.getCurrentSlide()===relativeSlide&&relativeView!.forward()==='hold')return;
  if(deck.getCurrentSlide()===barycentricSlide&&barycentric!.forward()==='hold')return;
  if(deck.getCurrentSlide()===contactSlide&&contact!.forward()==='hold')return;
  if(deck.getCurrentSlide()===scpSlide&&scp!.forward()==='hold')return;
  if(deck.getCurrentSlide()===planningSCPSlide&&planningSCP!.forward()==='hold')return;
  if(deck.getCurrentSlide()===pipeline&&(deck.getIndices().f??-1)===2){
    tracking!.forward();
  }
  if(deck.getCurrentSlide()===encounterSlide&&(deck.getIndices().f??-1)<objectiveCues.collision){
    encounter!.forward();
  }
  deck.next();
}
function previous(){
  stopCornellSetup();
  const theory=theoryViews.find(view=>view.slide===deck.getCurrentSlide());
  if(theory&&theory.back()==='hold')return;
  if(deck.getCurrentSlide()===normalizationSlide&&normalization!.back()==='hold')return;
  if(deck.getCurrentSlide()===roadmapSlide&&roadmap!.back()==='hold')return;
  if(deck.getCurrentSlide()===relativeSlide&&relativeView!.back()==='hold')return;
  if(deck.getCurrentSlide()===barycentricSlide&&barycentric!.back()==='hold')return;
  if(deck.getCurrentSlide()===contactSlide&&contact!.back()==='hold')return;
  if(deck.getCurrentSlide()===scpSlide&&scp!.back()==='hold')return;
  if(deck.getCurrentSlide()===planningSCPSlide){
    planningSCP!.back();
    // The collision hold belongs to the preceding slide, not a duplicate stop.
    if(planningSCP!.active)return;
  }
  deck.prev();
}
function jumpToSlide(number:number){
  const slide=deck.getSlides()[number-1];
  if(!slide)return;
  const {h,v}=deck.getIndices(slide);
  deck.slide(h,v,-1);
  syncCoverEntry();
  syncCornellSetupEntry();
  // Also reset a jump to the current slide, which emits no slidechanged event.
  tracking?.reset();scp?.reset();syncPlanningEntry();syncContactEntry();syncBarycentricEntry();syncRelativeEntry();syncNormalizationEntry();syncTheoryEntry();roadmap?.reset();
}
function syncPlanningEntry(previousSlide?:HTMLElement){
  const cue=encounterSlide?.querySelector<HTMLElement>('.encounter-cue');
  if(deck.getCurrentSlide()===encounterSlide){
    if((deck.getIndices().f??-1)>=objectiveCues.collision){
      cue!.classList.add('visible');encounter!.hold();
    }else{
      cue!.classList.remove('visible');encounter!.reset();
      // Commit the centered starting layout before the existing shift transition.
      void encounterSlide!.offsetWidth;
      cue!.classList.add('visible');
      encounter!.start(window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:theme.PROBLEM_INTRO.shift_seconds*1000);
    }
  }else{encounter?.reset();cue?.classList.add('visible');}
  if(deck.getCurrentSlide()===planningSCPSlide){
    const slides=deck.getSlides();
    if(previousSlide&&slides.indexOf(previousSlide)>slides.indexOf(planningSCPSlide!))planningSCP!.hold();
    else {planningSCP!.reset();planningSCP!.forward();}
  }else planningSCP?.reset(1);
}
function syncRelativeEntry(previousSlide?:HTMLElement){
  if(deck.getCurrentSlide()===relativeSlide){
    if(previousSlide===normalizationSlide)relativeView?.hold();
    else relativeView?.start(Boolean(barycentricSlide)||relativeSlide?.dataset.relativeEntry==='centered');
  }
  else relativeView?.reset();
}
function syncBarycentricEntry(previousSlide?:HTMLElement){
  if(deck.getCurrentSlide()===barycentricSlide){
    if(previousSlide===relativeSlide)barycentric?.hold();else barycentric?.start();
  }else barycentric?.reset();
}
function syncNormalizationEntry(previousSlide?:HTMLElement){
  if(deck.getCurrentSlide()===normalizationSlide){
    if(previousSlide?.classList.contains('theory-slide'))normalization?.hold();else normalization?.start();
  }
  else normalization?.reset();
}
function syncContactEntry(previousSlide?:HTMLElement){
  // Replacing the scaling plot and rotating/spawning the robots is one cue.
  if(deck.getCurrentSlide()===contactSlide){
    if(previousSlide===contactCasesSlide||previousSlide===relativeSlide||previousSlide===barycentricSlide)contact?.hold();
    else contact?.start();
  }
  else contact?.reset();
}

// Shared fixed master. Optional linear fragments use Reveal's native history.
const deck = new Reveal({
  width: theme.SLIDE.width,
  height: theme.SLIDE.height,
  margin: 0,
  minScale: 0.05,
  maxScale: 4,
  center: false,
  controls: false,
  progress: false,
  slideNumber: false,
  hash: false,
  transition: 'none',
  backgroundTransition: 'none',
  autoAnimate: false,
  autoSlide: 0,
  touch: false,
  overview: false,
  keyboard: {13:advance,32:advance,34:advance,39:advance,40:advance,
    8:previous,33:previous,37:previous,38:previous},
  plugins: [presenterPlugin({advance,previous,jump:jumpToSlide})],
});
document.fonts.ready.then(async () => {
  await deck.initialize();
  const count=deck.getTotalSlides();
  for (const [index,slide] of Array.from(document.querySelectorAll('.slides>section')).entries()) {
    const current=slide.querySelector('.slide-current'),total=slide.querySelector('.slide-total');
    if(current)current.textContent=String(index+1).padStart(2,'0');
    if(total)total.textContent=String(count).padStart(2,'0');
  }
  layoutEquationCallouts();
  const annotations = new ResizeObserver(layoutEquationCallouts);
  document.querySelectorAll('.equation-composition').forEach(element=>annotations.observe(element));
  deck.on('resize',layoutEquationCallouts);
  deck.on('slidechanged',layoutEquationCallouts);
  deck.on('fragmentshown',layoutEquationCallouts);
  deck.on('fragmentshown',event=>{
    const index=Number((event as any).fragment.dataset.fragmentIndex);
    if(deck.getCurrentSlide()===pipeline&&index===2)tracking!.start();
    if(deck.getCurrentSlide()===encounterSlide&&index===objectiveCues.collision)encounter!.hold();
  });
  deck.on('fragmenthidden',event=>{
    const index=Number((event as any).fragment.dataset.fragmentIndex);
    if(deck.getCurrentSlide()===pipeline&&index===2)tracking!.reset();
    if(deck.getCurrentSlide()===encounterSlide&&index===objectiveCues.collision)encounter!.hold();
    layoutEquationCallouts();
  });
  deck.on('slidechanged',event=>{
    syncCoverEntry();
    syncCornellSetupEntry();
    if(deck.getCurrentSlide()===roadmapSlide&&(event as any).previousSlide===fleetSlide)roadmap?.hold();
    else roadmap?.reset();
    syncContactEntry((event as any).previousSlide);
    syncBarycentricEntry((event as any).previousSlide);
    syncRelativeEntry((event as any).previousSlide);
    syncNormalizationEntry((event as any).previousSlide);
    syncTheoryEntry((event as any).previousSlide);
    syncPlanningEntry((event as any).previousSlide);
    if(deck.getCurrentSlide()!==scpSlide)scp?.reset();
    if(deck.getCurrentSlide()===pipeline&&(deck.getIndices().f??-1)>=2)tracking!.hold();
    else tracking?.reset();
  });
  const pause=()=>{clearTimeout(cornellSetupTimer);covers.forEach(cover=>cover.animation.pause());planningSCP?.pause();encounter?.pause();tracking?.pause();scp?.pause();contact?.pause();barycentric?.pause();relativeView?.pause();normalization?.pause();roadmap?.pause();theoryViews.forEach(view=>view.pause());};
  deck.on('paused',pause);
  const resumeAutomatic=()=>{
    if(deck.isPaused())return;
    resumeCornellSetup();
    if(deck.getCurrentSlide()===relativeSlide)relativeView?.resume();
    if(deck.getCurrentSlide()===barycentricSlide)barycentric?.resume();
    covers.find(cover=>deck.getCurrentSlide()===cover.slide)?.animation.resume();
    const view=theoryViews.find(view=>deck.getCurrentSlide()===view.slide);
    if(view&&(!!view.slide.dataset.finaleKind||['coupling','insertion'].includes(view.slide.dataset.sciKind??'')||view.slide.classList.contains('bounds-slide')||view.slide.classList.contains('obstacle-slide')||view.slide.classList.contains('priority-slide')||view.slide.classList.contains('cornell-phase-slide')||view.slide.classList.contains('cornell-fleet-slide'))&&'resume' in view)view.resume();
  };
  deck.on('resumed',resumeAutomatic);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)pause();else resumeAutomatic();
  });
  if (document.body.dataset.linear === 'true') {
    // Ordinary clicks advance; links and native presentation controls stay usable.
    document.querySelector('.reveal')!.addEventListener('click', event => {
      const target=event.target as Element;
      if (!target.closest('a,button,input,textarea,select,[contenteditable="true"]')) advance();
    });
    document.querySelector('.reveal')!.addEventListener('contextmenu',event=>{
      if((event.target as Element).closest('a,input,textarea,[contenteditable="true"]'))return;
      event.preventDefault();previous();
    });
    deck.registerKeyboardShortcut('Click / Space / →', 'Next step, including during playback');
  }
  // Capture number entry before Reveal handles Enter/Backspace as next/previous.
  // null means normal navigation; an empty string is an entry edited to empty.
  let slideNumber:string|null=null;
  const cancelSlideNumber=()=>{slideNumber=null;};
  document.addEventListener('keydown',event=>{
    const target=event.target;
    if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||
      deck.isPaused()||deck.isOverlayOpen()||
      (target instanceof HTMLElement&&(target.isContentEditable||
        target.closest('input,textarea,select,button,a,dialog,.speaker-notes')))){
      cancelSlideNumber();return;
    }
    if(/^\d$/.test(event.key)){
      if(!event.repeat)slideNumber=(slideNumber??'')+event.key;
    }else if(slideNumber!==null&&event.key==='Enter'){
      const number=Number(slideNumber);
      cancelSlideNumber();
      if(Number.isSafeInteger(number)&&number>=1)jumpToSlide(number);
    }else if(slideNumber!==null&&event.key==='Backspace'){
      slideNumber=slideNumber.slice(0,-1);
    }else if(slideNumber!==null&&event.key==='Escape'){
      cancelSlideNumber();
    }else{
      if(event.key!=='Shift')cancelSlideNumber();
      return;
    }
    event.preventDefault();event.stopImmediatePropagation();
  },true);
  document.addEventListener('pointerdown',cancelSlideNumber,true);
  document.addEventListener('focusin',cancelSlideNumber);
  window.addEventListener('blur',cancelSlideNumber);
  document.addEventListener('visibilitychange',cancelSlideNumber);
  deck.on('beforeslidechange',cancelSlideNumber);
  deck.registerKeyboardShortcut('Number + Enter', 'Jump to slide (Backspace edits, Esc cancels)');
  syncPlanningEntry();
  syncContactEntry();
  syncBarycentricEntry();
  syncRelativeEntry();
  syncNormalizationEntry();
  syncTheoryEntry();
  if(deck.getCurrentSlide()===roadmapSlide)roadmap?.start();
  syncCoverEntry();
  syncCornellSetupEntry();
  document.body.dataset.ready = 'true';
});
