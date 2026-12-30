import type Reveal from 'reveal.js';
import theme from '../generated/theme.json';
import {presenterShell,CLICK_CUE} from './presenter-shell';
import {presenterSettings} from './presenter-settings';
import {createNoteStore} from './presenter-persistence';
import {renderSlideGrid,copySlideCanvas} from './presenter-grid';

type Navigation = {advance:()=>void; previous:()=>void; jump:(number:number)=>void};

// One input path for the laptop controls. Calls the audience's cue handlers,
// including their animation holds, rather than advancing a second Reveal deck.
export function presenterKeyboard(navigation:Navigation, blank:()=>void) {
  let digits:string|null=null;
  return (key:string) => {
    if(/^\d$/.test(key)){digits=(digits??'')+key;return true;}
    if(digits!==null){
      if(key==='Backspace'){digits=digits.slice(0,-1);return true;}
      if(key==='Escape'){digits=null;return true;}
      if(key==='Enter'){
        const number=Number(digits);digits=null;
        if(Number.isSafeInteger(number)&&number>0)navigation.jump(number);
        return true;
      }
      if(key!=='Shift')digits=null;
    }
    if(['Enter',' ','ArrowRight','ArrowDown','PageDown'].includes(key)){navigation.advance();return true;}
    if(['Backspace','ArrowLeft','ArrowUp','PageUp'].includes(key)){navigation.previous();return true;}
    if(['b','B','.'].includes(key)){blank();return true;}
    return false;
  };
}

export function presenterPlugin(navigation:Navigation) {
  let deck:Reveal.Api, popup:Window|null=null, cleanup=()=>{};
  let storage:Storage|null=null;
  try{storage=window.localStorage;}catch{/* Browser storage may be disabled. */}
  const deckPath=window.location.pathname.replace(/\/$/,'/Opening.html');
  // Only the local presentation server provides file-backed notes. Static
  // exports keep edits in this browser without polling a nonexistent endpoint.
  const localNotes=['localhost','127.0.0.1'].includes(window.location.hostname)
    &&['/Opening.html','/Template.html','/SCP.html'].includes(deckPath);
  const notesURL=new URL(`/api/presenter-notes?deck=${encodeURIComponent(deckPath)}`,window.location.href);
  const drafts=createNoteStore(storage,`sp-presenter-notes:v1:${deckPath}:`,localNotes?{
    async load(){
      const response=await fetch(notesURL,{signal:AbortSignal.timeout(2500)});
      if(!response.ok)throw Error('Notes file unavailable');
      return response.json();
    },
    async save(key,text){
      const response=await fetch(notesURL,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,text}),keepalive:true,signal:AbortSignal.timeout(4000)});
      if(!response.ok)throw Error('Could not save notes');
    },
  }:null);
  const settingsKey='sp-presenter-settings:v1';
  let settings=presenterSettings(null);
  try{settings=presenterSettings(JSON.parse(storage?.getItem(settingsKey)??'null'));}catch{/* Use defaults. */}
  const saveSettings=()=>{try{storage?.setItem(settingsKey,JSON.stringify(settings));}catch{/* Retain this window's layout. */}};
  function open(){
    if(popup&&!popup.closed){popup.focus();return;}
    cleanup();
    popup=window.open('about:blank','',`popup,width=${theme.PRESENTER.window_width},height=${theme.PRESENTER.window_height}`);
    if(!popup){window.alert('Allow pop-ups for this presentation, then press S again to open presenter view.');return;}
    const view=popup,doc=view.document,P=theme.PRESENTER;
    doc.open();
    doc.write(presenterShell());
    doc.close();
    const get=<T extends HTMLElement>(id:string)=>doc.getElementById(id) as T;
    const editor=get<HTMLTextAreaElement>('notes');
    const bullets=get<HTMLTextAreaElement>('bullets'),addBullet=get<HTMLButtonElement>('add-bullet');
    let activeNoteKey='',activeBulletsKey='';
    editor.disabled=bullets.disabled=drafts.loading;
    const updateNotesStatus=()=>{
      for(const [key,id] of [[activeNoteKey,'notes-status'],[activeBulletsKey,'bullets-status']]){
        const status=drafts.status(key),label=get(id);
        if(label.textContent!==status)label.textContent=status;
        label.dataset.saved=String(status==='Saved to file'||status==='Saved in browser');
      }
    };
    const saveNote=()=>{drafts.write(activeNoteKey,editor.value);updateNotesStatus();};
    editor.addEventListener('input',saveNote);
    const saveBullets=()=>{drafts.write(activeBulletsKey,bullets.value);updateNotesStatus();};
    bullets.addEventListener('input',saveBullets);
    bullets.addEventListener('blur',()=>{void drafts.flush();});
    addBullet.addEventListener('mousedown',event=>event.preventDefault());
    addBullet.onclick=()=>{
      if(bullets.disabled||!activeBulletsKey)return;
      // Append without replacing existing points or a selected passage.
      const end=bullets.value.length;
      const prefix=end&&!bullets.value.endsWith('\n')?'\n':'';
      bullets.focus({preventScroll:true});bullets.setRangeText(`${prefix}• `,end,end,'end');saveBullets();
    };
    bullets.addEventListener('keydown',event=>{
      if(event.key!=='Enter'||event.shiftKey||event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return;
      const start=bullets.selectionStart,end=bullets.selectionEnd;
      if(start!==end)return;
      const lineStart=bullets.value.lastIndexOf('\n',start-1)+1;
      const lineEnd=bullets.value.indexOf('\n',start);
      const line=bullets.value.slice(lineStart,lineEnd<0?undefined:lineEnd);
      const marker=line.match(/^(\s*[•*-] )/);
      if(!marker||start<lineStart+marker[0].length)return;
      event.preventDefault();
      if(!line.slice(marker[0].length).trim())bullets.setRangeText('',lineStart,lineStart+line.length,'end');
      else bullets.setRangeText(`\n${marker[0]}`,start,end,'end');
      saveBullets();
    });
    const insertClick=get<HTMLButtonElement>('insert-click');
    // Keep the caret/selection when clicking the toolbar. Keyboard activation
    // also uses the textarea's retained selection, then returns focus to it.
    insertClick.addEventListener('mousedown',event=>event.preventDefault());
    insertClick.onclick=()=>{
      if(editor.disabled||!activeNoteKey)return;
      const start=editor.selectionStart,end=editor.selectionEnd;
      const before=start>0&&!/\s/.test(editor.value[start-1])?' ':'';
      const after=end===editor.value.length||!/\s/.test(editor.value[end])?' ':'';
      editor.focus({preventScroll:true});
      editor.setRangeText(`${before}${CLICK_CUE}${after}`,start,end,'end');
      saveNote();
    };
    editor.addEventListener('blur',()=>{void drafts.flush();});
    const picker=get<HTMLDialogElement>('slide-picker');
    let clearGrid=()=>{},returnFocus:HTMLElement|null=null;
    function closeGrid(){
      picker.close();clearGrid();get('open-grid').setAttribute('aria-expanded','false');
      returnFocus?.focus({preventScroll:true});
    }
    function toggleGrid(){
      if(picker.open){closeGrid();return;}
      returnFocus=doc.activeElement as HTMLElement;
      handleKey=presenterKeyboard(navigation,blank);
      void drafts.flush();picker.showModal();get('open-grid').setAttribute('aria-expanded','true');
      clearGrid=renderSlideGrid(get<HTMLIFrameElement>('slide-grid'),deck.getSlides(),deck.getCurrentSlide(),number=>{
        closeGrid();navigation.jump(number);sync();get('open-grid').focus();
      },onKey);
    }
    get('open-grid').onclick=toggleGrid;
    get('grid-close').onclick=closeGrid;
    picker.addEventListener('cancel',event=>{event.preventDefault();closeGrid();});
    const divider=get('divider'),workspace=get('workspace');
    const bulletsDivider=get('bullets-divider'),bulletsPane=get('bullets-pane');
    const slidePane=bulletsPane.parentElement!,controls=slidePane.querySelector('nav')!;
    const bulletsMaximum=()=>view.innerWidth<=P.stack_width?P.bullets_max_height:
      Math.max(P.bullets_min_height,Math.min(P.bullets_max_height,
        slidePane.clientHeight-controls.offsetHeight-P.preview_min_height-2*P.pane_gap-P.bullets_resize_size));
    function applyBulletsHeight(){
      // Keep the preferred height when a smaller window temporarily constrains it.
      const maximum=bulletsMaximum(),height=Math.min(settings.bulletsHeight,maximum);
      doc.documentElement.style.setProperty('--bullets-height',`${height}px`);
      bulletsDivider.setAttribute('aria-valuemin',String(P.bullets_min_height));
      bulletsDivider.setAttribute('aria-valuemax',String(Math.round(maximum)));
      bulletsDivider.setAttribute('aria-valuenow',String(Math.round(height)));
      bulletsDivider.setAttribute('aria-valuetext',`${Math.round(height)} pixels tall`);
    }
    function applySettings(){
      doc.documentElement.style.setProperty('--preview-share',String(settings.previewShare));
      doc.documentElement.style.setProperty('--notes-size',`${settings.fontSize}px`);
      doc.documentElement.style.setProperty('--bullets-size',`${settings.bulletsFontSize}px`);
      get('text-size').textContent=String(settings.fontSize);
      get('bullets-size').textContent=String(settings.bulletsFontSize);
      get<HTMLButtonElement>('text-smaller').disabled=settings.fontSize<=P.notes_size_min;
      get<HTMLButtonElement>('text-larger').disabled=settings.fontSize>=P.notes_size_max;
      get<HTMLButtonElement>('bullets-smaller').disabled=settings.bulletsFontSize<=P.bullets_size_min;
      get<HTMLButtonElement>('bullets-larger').disabled=settings.bulletsFontSize>=P.bullets_size_max;
      divider.setAttribute('aria-valuemin',String(Math.round(P.preview_min*100)));
      divider.setAttribute('aria-valuemax',String(Math.round(P.preview_max*100)));
      divider.setAttribute('aria-valuenow',String(Math.round(settings.previewShare*100)));
      divider.setAttribute('aria-valuetext',`${Math.round(settings.previewShare*100)}% slide, ${Math.round((1-settings.previewShare)*100)}% notes`);
      applyBulletsHeight();
    }
    const changeFont=(amount:number)=>{settings=presenterSettings({...settings,fontSize:settings.fontSize+amount});applySettings();saveSettings();};
    get('text-smaller').onclick=()=>changeFont(-P.notes_size_step);
    get('text-larger').onclick=()=>changeFont(P.notes_size_step);
    const changeBulletsFont=(amount:number)=>{settings=presenterSettings({...settings,bulletsFontSize:settings.bulletsFontSize+amount});applySettings();saveSettings();};
    get('bullets-smaller').onclick=()=>changeBulletsFont(-P.notes_size_step);
    get('bullets-larger').onclick=()=>changeBulletsFont(P.notes_size_step);
    const changeSplit=(share:number)=>{settings=presenterSettings({...settings,previewShare:share});applySettings();};
    let dragging=false;
    divider.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      dragging=true;divider.setPointerCapture(event.pointerId);doc.body.classList.add('resizing');event.preventDefault();
    });
    divider.addEventListener('pointermove',event=>{
      if(!dragging)return;
      const rect=workspace.getBoundingClientRect();changeSplit((event.clientX-rect.left)/rect.width);
    });
    const stopDragging=()=>{dragging=false;doc.body.classList.remove('resizing');saveSettings();};
    divider.addEventListener('pointerup',stopDragging);
    divider.addEventListener('pointercancel',stopDragging);
    divider.addEventListener('lostpointercapture',stopDragging);
    divider.addEventListener('keydown',event=>{
      const changes:Record<string,number>={ArrowLeft:settings.previewShare-P.splitter_step,ArrowRight:settings.previewShare+P.splitter_step,Home:P.preview_min,End:P.preview_max};
      if(event.key in changes){event.preventDefault();event.stopPropagation();changeSplit(changes[event.key]);saveSettings();}
    });
    const changeBulletsHeight=(height:number)=>{
      settings=presenterSettings({...settings,bulletsHeight:Math.min(height,bulletsMaximum())});applyBulletsHeight();
    };
    let bulletsDrag:{y:number;height:number}|null=null;
    bulletsDivider.addEventListener('pointerdown',event=>{
      if(event.button!==0)return;
      bulletsDrag={y:event.clientY,height:bulletsPane.getBoundingClientRect().height};
      bulletsDivider.focus({preventScroll:true});
      bulletsDivider.setPointerCapture(event.pointerId);doc.body.classList.add('resizing-bullets');event.preventDefault();
    });
    bulletsDivider.addEventListener('pointermove',event=>{
      if(bulletsDrag)changeBulletsHeight(bulletsDrag.height+bulletsDrag.y-event.clientY);
    });
    const stopBulletsDrag=()=>{bulletsDrag=null;doc.body.classList.remove('resizing-bullets');saveSettings();};
    bulletsDivider.addEventListener('pointerup',stopBulletsDrag);
    bulletsDivider.addEventListener('pointercancel',stopBulletsDrag);
    bulletsDivider.addEventListener('lostpointercapture',stopBulletsDrag);
    bulletsDivider.addEventListener('keydown',event=>{
      const height=bulletsPane.getBoundingClientRect().height;
      const changes:Record<string,number>={ArrowUp:height+P.bullets_resize_step,ArrowDown:height-P.bullets_resize_step,Home:P.bullets_min_height,End:bulletsMaximum()};
      if(event.key in changes){event.preventDefault();event.stopPropagation();changeBulletsHeight(changes[event.key]);saveSettings();}
    });
    applySettings();
    const layoutObserver=new ResizeObserver(applyBulletsHeight);
    layoutObserver.observe(slidePane);layoutObserver.observe(controls);
    const frame=doc.querySelector('iframe')!;
    const mirrorDoc=frame.contentDocument!;
    mirrorDoc.open();mirrorDoc.write('<!doctype html><html><head></head><body><div class="reveal"><div class="slides"></div></div></body></html>');mirrorDoc.close();
    // Reuse the exported, self-contained styles/fonts; never load or execute
    // another presentation. This preview has no trajectory or animation clock.
    document.querySelectorAll('style').forEach(style=>mirrorDoc.head.append(style.cloneNode(true)));
    const override=mirrorDoc.createElement('style');
    override.textContent=`html,body{width:100%;height:100%;overflow:hidden}.reveal{position:absolute;width:${theme.SLIDE.width}px;height:${theme.SLIDE.height}px;transform-origin:0 0}.reveal .slides{position:absolute;inset:0;width:100%;height:100%;margin:0;transform:none!important;zoom:1!important}.reveal .slides>section{display:block!important;visibility:visible!important;transform:none!important}.reveal *{transition:none!important;animation:none!important}.reveal .notes{display:none!important}`;
    mirrorDoc.head.append(override);
    const mirrorRoot=mirrorDoc.querySelector<HTMLElement>('.reveal')!,slides=mirrorDoc.querySelector('.slides')!;
    let source:HTMLElement|null=null,nodes=new Map<Node,Node>(),observer:MutationObserver|null=null;
    let animated=new Set<Element>();
    function clone(node:Node):Node{
      // Sample the audience's video on the preview canvas, without starting a second decoder.
      if(node instanceof HTMLVideoElement&&node.classList.contains('campus-flight'))return mirrorDoc.createComment('campus');
      const copy=mirrorDoc.importNode(node,false);nodes.set(node,copy);
      node.childNodes.forEach(child=>copy.appendChild(clone(child)));
      return copy;
    }
    function syncAttributes(from:Element,to:Element){
      for(const attr of Array.from(to.attributes))if(!from.hasAttribute(attr.name))to.removeAttribute(attr.name);
      for(const attr of Array.from(from.attributes))if(to.getAttribute(attr.name)!==attr.value)to.setAttribute(attr.name,attr.value);
    }
    function sync(){
      if(view.closed)return;
      const current=deck.getCurrentSlide();
      if(current!==source){
        observer?.disconnect();source=current;nodes=new Map();animated.clear();
        slides.replaceChildren(clone(current));
        observer=new MutationObserver(records=>{
          for(const record of records){
            const target=nodes.get(record.target);if(!target)continue;
            if(record.type==='attributes')syncAttributes(record.target as Element,target as Element);
            else if(record.type==='characterData')target.textContent=record.target.textContent;
            else{
              // Retire replaced mappings (text labels may update every frame).
              const forget=(node:Node)=>{nodes.delete(node);node.childNodes.forEach(forget);};
              record.removedNodes.forEach(forget);
              target.replaceChildren(...Array.from(record.target.childNodes,clone));
            }
          }
        });
        observer.observe(current,{attributes:true,characterData:true,childList:true,subtree:true});
      }
      // CSS reveals are sampled from the audience too, instead of starting a
      // separate CSS animation when the fragment appears in the preview.
      for(const element of animated){const copy=nodes.get(element) as Element|undefined;if(copy)syncAttributes(element,copy);}
      animated.clear();
      for(const animation of current.getAnimations({subtree:true})){
        const effect=animation.effect as KeyframeEffect,element=effect?.target;
        const copy=element&&nodes.get(element) as HTMLElement|undefined;
        if(!element||!copy)continue;
        const computed=getComputedStyle(element);
        for(const key of Object.keys(effect.getKeyframes()[0]??{})){
          if(['offset','computedOffset','easing','composite'].includes(key))continue;
          const property=key.replace(/[A-Z]/g,letter=>`-${letter.toLowerCase()}`);
          copy.style.setProperty(property,computed.getPropertyValue(property));
        }
        animated.add(element);
      }
      current.querySelectorAll('canvas').forEach(canvas=>{
        const copy=nodes.get(canvas) as HTMLCanvasElement|undefined;
        if(copy)copySlideCanvas(canvas,copy);
      });
      const surface=doc.querySelector<HTMLElement>('.preview-surface')!;
      const availableWidth=Math.max(0,surface.clientWidth-28),availableHeight=Math.max(0,surface.clientHeight-28);
      const previewWidth=Math.min(availableWidth,availableHeight*theme.SLIDE.width/theme.SLIDE.height);
      get('preview').style.width=`${previewWidth}px`;
      get('preview').style.height=`${previewWidth*theme.SLIDE.height/theme.SLIDE.width}px`;
      const scale=Math.min(frame.clientWidth/theme.SLIDE.width,frame.clientHeight/theme.SLIDE.height);
      mirrorRoot.style.transform=`scale(${scale})`;
      const all=deck.getSlides(),index=all.indexOf(current);
      get('position').textContent=`${String(index+1).padStart(2,'0')} / ${all.length}`;
      const fragment=current.querySelector('.current-fragment');
      const fragmentNote=fragment?.querySelector('aside.notes');
      const note=fragmentNote??current.querySelector('aside.notes');
      const noteText=fragment?.getAttribute('data-notes')??note?.textContent??current.getAttribute('data-notes')??'';
      const noteScope=fragment&&(fragmentNote||fragment.hasAttribute('data-notes'))?`fragment-${fragment.getAttribute('data-fragment-index')}`:'slide';
      const slideKey=current.id||current.getAttribute('aria-label')||index;
      const noteKey=JSON.stringify([slideKey,noteScope]);
      const noteValue=drafts.read(noteKey,noteText);
      if(activeNoteKey!==noteKey){
        if(activeNoteKey)void drafts.flush();
        activeNoteKey=noteKey;editor.value=noteValue;editor.scrollTop=0;
      }else if(editor.value!==noteValue&&!editor.matches(':focus'))editor.value=noteValue;
      // Bullets belong to the whole slide, even when fragment notes change.
      const bulletsKey=JSON.stringify([slideKey,'bullets']),bulletsValue=drafts.read(bulletsKey,'');
      if(activeBulletsKey!==bulletsKey){
        if(activeBulletsKey)void drafts.flush();
        activeBulletsKey=bulletsKey;bullets.value=bulletsValue;bullets.scrollTop=0;
      }else if(bullets.value!==bulletsValue&&!bullets.matches(':focus'))bullets.value=bulletsValue;
      editor.disabled=bullets.disabled=addBullet.disabled=drafts.loading;
      insertClick.disabled=editor.disabled;
      updateNotesStatus();
      get('blank').hidden=!deck.isPaused();
      get('blank-toggle').textContent=deck.isPaused()?'Show slides':'Blank';
    }
    const blank=()=>deck.togglePause();
    const run=(action:()=>void)=>{action();sync();};
    get('next').onclick=()=>run(navigation.advance);
    get('previous').onclick=()=>run(navigation.previous);
    get('blank-toggle').onclick=()=>run(blank);
    const input=doc.querySelector('input')!;input.max=String(deck.getTotalSlides());
    doc.querySelector('form')!.onsubmit=event=>{event.preventDefault();run(()=>navigation.jump(Number(input.value)));input.blur();};
    let handleKey=presenterKeyboard(navigation,blank);
    const onKey=(event:KeyboardEvent)=>{
      const target=event.target as HTMLElement;
      if(event.isComposing)return;
      const editing=!!target.closest('input,textarea,select,[contenteditable="true"]');
      const gridKey=event.key.toLowerCase()==='g'&&!event.altKey&&
        ((event.shiftKey&&(event.ctrlKey||event.metaKey))||(!event.ctrlKey&&!event.metaKey&&!editing));
      if(gridKey){event.preventDefault();if(!event.repeat)toggleGrid();return;}
      if(picker.open){if(event.key==='Escape'){event.preventDefault();closeGrid();}return;}
      if(event.ctrlKey||event.metaKey||event.altKey||editing||target.closest('[role="separator"]'))return;
      // Retain native Enter/Space activation of focused controls.
      if(target.closest('button')&&['Enter',' '].includes(event.key))return;
      if(handleKey(event.key)){event.preventDefault();sync();}
    };
    doc.addEventListener('keydown',onKey);mirrorDoc.addEventListener('keydown',onKey);
    doc.addEventListener('pointerdown',()=>{handleKey=presenterKeyboard(navigation,blank);});
    editor.addEventListener('focus',()=>{handleKey=presenterKeyboard(navigation,blank);});
    bullets.addEventListener('focus',()=>{handleKey=presenterKeyboard(navigation,blank);});
    view.addEventListener('blur',()=>{handleKey=presenterKeyboard(navigation,blank);});
    mirrorDoc.addEventListener('click',event=>{event.preventDefault();run(navigation.advance);});
    mirrorDoc.addEventListener('contextmenu',event=>{event.preventDefault();run(navigation.previous);});
    let elapsed=0,started:number|null=null;
    const tickTimer=()=>{
      const seconds=Math.floor((elapsed+(started===null?0:Date.now()-started))/1000);
      get('timer').textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
      get('timer').classList.toggle('over',seconds>=P.talk_seconds);
    };
    get('timer-toggle').onclick=()=>{
      if(started===null){started=Date.now();get('timer-toggle').textContent='Pause timer';}
      else{elapsed+=Date.now()-started;started=null;get('timer-toggle').textContent='Resume timer';}
      tickTimer();
    };
    get('timer-reset').onclick=()=>{elapsed=0;started=null;get('timer-toggle').textContent='Start timer';tickTimer();};
    sync();
    const interval=window.setInterval(()=>{if(view.closed){cleanup();return;}sync();tickTimer();},1000/P.preview_fps);
    cleanup=()=>{clearInterval(interval);observer?.disconnect();layoutObserver.disconnect();clearGrid();nodes.clear();void drafts.flush();};
    view.addEventListener('pagehide',cleanup,{once:true});
    view.focus();
  }
  return {
    id:'notes',
    init(api:Reveal.Api){
      deck=api;
      deck.addKeyBinding({keyCode:83,key:'S',description:'Open presenter view on laptop'},open);
      window.addEventListener('online',()=>{void drafts.retry();});
      window.addEventListener('pagehide',()=>{cleanup();drafts.dispose();if(popup&&!popup.closed)popup.close();});
    },
    open,
  };
}
