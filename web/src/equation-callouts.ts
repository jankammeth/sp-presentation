import theme from '../generated/theme.json';

/** Position static annotations from the actual typeset terms, not guessed pixels. */
export function layoutEquationCallouts() {
  // Align the newly revealed constraint with the existing TeX problem column.
  for(const problem of document.querySelectorAll<HTMLElement>('.objective-problem')){
    const expression=problem.querySelector<SVGElement>('[data-problem-variant][data-active="true"] .latex-math .term-objective');
    const bounds=problem.getBoundingClientRect();
    if(expression&&bounds.width){
      const scale=bounds.width/problem.offsetWidth;
      problem.style.setProperty('--problem-indent',`${(expression.getBoundingClientRect().left-bounds.left)/scale}px`);
      const math=problem.querySelector<SVGElement>('[data-problem-variant="continuous"] .problem-math .latex-math');
      if(math)problem.style.setProperty('--problem-width',`${math.getBoundingClientRect().width/scale}px`);
    }
  }
  for (const composition of document.querySelectorAll<HTMLElement>('.equation-composition')) {
    const bounds=composition.getBoundingClientRect();
    if (!bounds.width) continue;
    const scale=bounds.width/composition.offsetWidth;
    const svg=composition.querySelector<SVGSVGElement>('.callout-leaders');
    if(!svg)continue;
    svg.setAttribute('viewBox',`0 0 ${composition.offsetWidth} ${composition.offsetHeight}`);
    svg.replaceChildren();
    for (const label of composition.querySelectorAll<HTMLElement>('.equation-callout')) {
      const targets=Array.from(composition.querySelectorAll<SVGElement>(`.latex-math .${label.dataset.target}`));
      if (!targets.length) continue;
      const rects=targets.flatMap(target=>[target,...target.querySelectorAll('use')])
        .map(target=>target.getBoundingClientRect()).filter(box=>box.width>0&&box.height>0);
      const rect={left:Math.min(...rects.map(r=>r.left)),right:Math.max(...rects.map(r=>r.right)),
        top:Math.min(...rects.map(r=>r.top)),bottom:Math.max(...rects.map(r=>r.bottom))};
      const left=(rect.left-bounds.left)/scale, right=(rect.right-bounds.left)/scale;
      const top=(rect.top-bounds.top)/scale, bottom=(rect.bottom-bounds.top)/scale;
      const middle=(left+right)/2;
      const annotation=document.createElementNS('http://www.w3.org/2000/svg','g');
      annotation.setAttribute('class',`tone-${label.dataset.tone}`);
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('class',`callout-line tone-${label.dataset.tone}`);
      if(label.classList.contains('intro-callout')){
        annotation.classList.add('intro-callout-line');
        const visible=label.classList.contains('fade-out')
          ? !label.classList.contains('visible')
          : label.classList.contains('current-fragment');
        annotation.style.visibility=visible?'visible':'hidden';
      }
      const labelX=label.dataset.target==='term-model'||label.dataset.target==='term-cost'
        ? Math.max(0,Math.min(composition.offsetWidth-label.offsetWidth,middle-label.offsetWidth/2))
        : left;
      if(label.dataset.style==='wash'){
        const pad=theme.CALLOUT.term_padding;
        const box=document.createElementNS('http://www.w3.org/2000/svg','rect');
        box.setAttribute('class',`callout-highlight callout-${label.dataset.style}`);
        for(const [key,value] of Object.entries({x:left-pad,y:top-pad,width:right-left+2*pad,height:bottom-top+2*pad}))box.setAttribute(key,String(value));
        annotation.append(box);
        if(label.dataset.placement==='right'){
          const math=composition.querySelector<SVGElement>('.problem-math .latex-math')!;
          const x=(math.getBoundingClientRect().right-bounds.left)/scale+theme.CALLOUT.label_gap;
          if(label.classList.contains('collision-callout'))label.style.maxWidth=`${Math.max(0,composition.offsetWidth-x)}px`;
          const labelTop=(top+bottom-label.offsetHeight)/2;
          label.style.left=`${x}px`;label.style.top=`${labelTop}px`;
          if(label.classList.contains('collision-callout')){
            const mathBottom=(math.getBoundingClientRect().bottom-bounds.top)/scale;
            composition.style.paddingBottom=`${theme.SLIDE.problem_detail_gap+Math.max(0,labelTop+label.offsetHeight-mathBottom)}px`;
          }
        }else{
          label.style.left=`${left}px`;label.style.top=`${top-pad-16-label.offsetHeight}px`;
        }
        svg.append(annotation);
        continue;
      }else if (label.dataset.style==='bracket') {
        // Include the SVG group's visible glyphs and tall limits.
        // Include its visible descendants so the bracket clears their ink.
        const topOfContents=Math.min(top,...targets.flatMap(target=>Array.from(target.querySelectorAll('*'))).map(element=>element.getBoundingClientRect()).filter(box=>box.width>0&&box.height>0).map(box=>(box.top-bounds.top)/scale));
        const y=topOfContents-18;
        label.style.left=`${labelX}px`;label.style.top=`${y-label.offsetHeight-12}px`;
        path.setAttribute('d',`M ${left} ${y+7} V ${y} H ${right} V ${y+7}`);
      } else if(label.dataset.style==='side'){
        const x=left-18,y=(top+bottom)/2;
        label.style.left=`${x-28-label.offsetWidth}px`;label.style.top=`${y-label.offsetHeight/2}px`;
        path.setAttribute('d',`M ${x+7} ${top} H ${x} V ${bottom} H ${x+7} M ${x} ${y} H ${x-18}`);
      } else {
        if(label.dataset.style==='term'){
          const pad=theme.CALLOUT.term_padding;
          const box=document.createElementNS('http://www.w3.org/2000/svg','rect');
          box.setAttribute('class','callout-highlight');
          for(const [key,value] of Object.entries({x:left-pad,y:top-pad,width:right-left+2*pad,height:bottom-top+2*pad}))box.setAttribute(key,String(value));
          annotation.append(box);
        }
        if(label.dataset.placement==='right'){
          const math=composition.querySelector<SVGElement>('.problem-math .latex-math')!;
          const x=(math.getBoundingClientRect().right-bounds.left)/scale+28;
          const y=(top+bottom)/2;
          label.style.left=`${x}px`;label.style.top=`${y-label.offsetHeight/2}px`;
          path.setAttribute('d',`M ${middle} ${bottom+8} V ${bottom+18} H ${x-12} V ${y}`);
        }else{
          const y=bottom+34;
          label.style.left=`${labelX}px`;label.style.top=`${y}px`;
          const anchor=label.dataset.target==='term-model'?middle:left+14;
          path.setAttribute('d',`M ${anchor} ${bottom+7} V ${y-10}`);
        }
      }
      annotation.append(path);svg.append(annotation);
    }
  }
}
