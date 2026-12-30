import theme from '../generated/theme.json';

export function copySlideCanvas(canvas:HTMLCanvasElement,target:HTMLCanvasElement){
  const ctx=target.getContext('2d');
  if(!ctx||!canvas.width||!canvas.height)return;
  ctx.clearRect(0,0,target.width,target.height);
  ctx.drawImage(canvas,0,0,target.width,target.height);
  const layer=canvas.nextElementSibling;
  if(layer instanceof HTMLVideoElement&&layer.classList.contains('campus-flight')&&layer.readyState>=2){
    const scale=target.width/theme.SLIDE.width;
    ctx.drawImage(layer,layer.offsetLeft*scale,layer.offsetTop*scale,layer.offsetWidth*scale,layer.offsetHeight*scale);
  }
}

// Snapshot the existing slide DOM and Canvas pixels. Browsing thumbnails must
// never navigate the audience deck or start a second animation/trajectory clock.
export function renderSlideGrid(frame:HTMLIFrameElement,slides:HTMLElement[],current:HTMLElement,
  select:(number:number)=>void,onKey:(event:KeyboardEvent)=>void){
  const doc=frame.contentDocument!,P=theme.PRESENTER;
  doc.open();doc.write('<!doctype html><html lang="en"><head></head><body><div class="slide-grid"></div></body></html>');doc.close();
  document.querySelectorAll('style').forEach(style=>doc.head.append(style.cloneNode(true)));
  const overrides=doc.createElement('style');
  overrides.textContent=`
    html,body{margin:0;width:100%;height:100%;overflow:auto;background:${theme.BACKGROUND};color:${theme.FOREGROUND}}
    *{box-sizing:border-box}.slide-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(${P.grid_tile_width}px,100%),1fr));gap:${P.grid_gap}px;padding:${P.grid_gap}px}
    .slide-tile{display:block;min-width:0;padding:0;overflow:hidden;cursor:pointer;text-align:left;border:2px solid ${theme.RULE};border-radius:${P.control_radius}px;background:${P.surface};color:${theme.FOREGROUND};font:${P.grid_label_size}px/1.4 '${theme.SANS_FONT}',sans-serif}
    .slide-tile:hover,.slide-tile:focus-visible{outline:2px solid ${theme.ROBOT_COLORS[0]};outline-offset:2px}.slide-tile[aria-current=true]{border-color:${theme.ROBOT_COLORS[0]};background:${P.accent_wash}}
    .thumb{position:relative;display:block;aspect-ratio:16/9;overflow:hidden;background:${theme.BACKGROUND};pointer-events:none}.caption{display:flex;align-items:baseline;gap:10px;min-height:3.8em;padding:10px 12px;border-top:1px solid ${theme.RULE}}.number{font-variant-numeric:tabular-nums;color:${theme.ROBOT_COLORS[0]};font-weight:600}.name{flex:1}.current{font-size:11px;color:${theme.ROBOT_COLORS[0]}}
    .thumb .reveal{position:absolute;left:0;top:0;width:${theme.SLIDE.width}px;height:${theme.SLIDE.height}px;transform-origin:0 0;pointer-events:none}
    .thumb .reveal .slides{position:absolute;inset:0;width:100%;height:100%;margin:0;transform:none!important;zoom:1!important}
    .thumb .reveal .slides>section{display:block!important;visibility:visible!important;opacity:1!important;transform:none!important;pointer-events:none}
    .thumb .reveal *{transition:none!important;animation:none!important}.thumb .notes{display:none!important}
  `;
  doc.head.append(overrides);
  const grid=doc.querySelector('.slide-grid')!;
  const previews:{thumb:HTMLElement;reveal:HTMLElement}[]=[];
  let selected:HTMLButtonElement|undefined;
  for(const [index,slide] of slides.entries()){
    const button=doc.createElement('button');button.type='button';button.className='slide-tile';
    const title=slide.getAttribute('aria-label')||`Slide ${index+1}`;
    button.setAttribute('aria-label',`Slide ${index+1}: ${title}`);
    if(slide===current){button.setAttribute('aria-current','true');selected=button;}
    const thumb=doc.createElement('span');thumb.className='thumb';thumb.setAttribute('aria-hidden','true');thumb.inert=true;
    const reveal=doc.createElement('div');reveal.className='reveal';
    const holder=doc.createElement('div');holder.className='slides';
    const copy=doc.importNode(slide,true);copy.removeAttribute('aria-hidden');
    copy.classList.remove('past','future');copy.classList.add('present');
    const canvases=Array.from(copy.querySelectorAll('canvas'));
    slide.querySelectorAll('canvas').forEach((canvas,i)=>{
      const target=canvases[i],style=getComputedStyle(canvas);
      // Bound thumbnail memory while preserving the original CSS dimensions.
      target.style.width=style.width;target.style.height=style.height;
      target.width=Math.min(canvas.width,P.grid_canvas_width);
      target.height=Math.max(1,Math.round(canvas.height*target.width/Math.max(1,canvas.width)));
      copySlideCanvas(canvas,target);
    });
    copy.querySelectorAll('script,aside.notes,video.campus-flight').forEach(node=>node.remove());
    holder.append(copy);reveal.append(holder);thumb.append(reveal);button.append(thumb);
    const caption=doc.createElement('span');caption.className='caption';
    const number=doc.createElement('span');number.className='number';number.textContent=String(index+1).padStart(2,'0');
    const name=doc.createElement('span');name.className='name';name.textContent=title;
    caption.append(number,name);
    if(slide===current){const label=doc.createElement('span');label.className='current';label.textContent='Current';caption.append(label);}
    button.append(caption);button.addEventListener('click',()=>select(index+1));grid.append(button);
    previews.push({thumb,reveal});
  }
  const resize=()=>previews.forEach(({thumb,reveal})=>reveal.style.transform=`scale(${thumb.clientWidth/theme.SLIDE.width})`);
  const observer=new ResizeObserver(resize);observer.observe(doc.documentElement);resize();
  doc.addEventListener('keydown',onKey);
  selected?.focus({preventScroll:true});selected?.scrollIntoView({block:'center'});
  return ()=>{observer.disconnect();doc.removeEventListener('keydown',onKey);grid.replaceChildren();};
}
