import {trackingReference} from './tracking-content.mjs';

// Presenter-supplied lineage. PDFs and photos are imported explicitly; ordinary
// builds embed the checked snapshots without reading the source repositories.
export function roadmapSlide(theme, images) {
  const R=theme.ROADMAP;
  const node=(name,stage,title,detail='',image='',paper=false)=>{
    const n=R[name];
    return `<div class="roadmap-stop roadmap-${name}" data-roadmap-stop="${stage}" style="--stop-x:${n.x}px;--stop-y:${n.y}px;--stop-width:${n.width}px;--stop-height:${n.height??0}px;--stop-label-y:${n.label_y}px">
      ${image?`<figure class="roadmap-image ${paper?'roadmap-paper':''}"><img src="${image}" alt="${name==='bachelor'?'Actual title page of the bachelor thesis':name==='iros'?'Actual first page of the IROS paper':name==='focus'?'Blue illuminated Way of Water robots during the Lake Zurich show':name==='venice'?'Yellow illuminated Way of Water robots beside the audience in Venice':'Figure 4.2 from the bachelor thesis: four sequential contact insertion stages'}"></figure>`:''}
      <div class="roadmap-caption"><span class="roadmap-label">${title}</span>${detail?`<span class="roadmap-detail">${detail}</span>`:''}</div>
    </div>`;
  };
  const a=R.focus,b=R.bachelor,i=R.iros,v=R.venice,p=R.prototype,s=R.semester;
  const paths=[
    `M ${a.anchor_x} ${a.anchor_y} C 880 660 1110 660 ${b.anchor_x} ${b.anchor_y}`,
    `M ${b.anchor_x} ${b.anchor_y} C 1690 660 1750 310 ${i.anchor_x} ${i.anchor_y} L ${v.anchor_x} ${v.anchor_y}`,
    `M ${b.anchor_x} ${b.anchor_y} C 1680 660 1710 790 2010 790 S 2920 660 ${p.anchor_x} ${p.anchor_y}`,
    `M ${p.anchor_x} ${p.anchor_y} C 3730 660 3950 660 ${s.anchor_x} ${s.anchor_y}`,
  ];
  return `<section class="slide-template roadmap-slide" aria-label="Research roadmap" data-roadmap-stage="focus">
    <div class="roadmap-viewport"><div class="roadmap-world">
      <svg class="roadmap-trail" viewBox="0 ${R.world_top} ${R.world_width} ${R.world_height}" aria-hidden="true">
        ${paths.map((d,index)=>`<path class="roadmap-route roadmap-route-${index+1}" data-roadmap-route="${index+1}" d="${d}"/>`).join('')}
        ${[a,b,i,v,p].map((n,index)=>`<circle class="roadmap-waypoint roadmap-waypoint-${index}" data-roadmap-waypoint="${[0,1,2,2,3][index]}" cx="${n.anchor_x}" cy="${n.anchor_y}" r="${R.node_radius}"/>`).join('')}
        <path class="roadmap-arrow" data-roadmap-waypoint="4" d="M ${s.anchor_x-R.arrow_size} ${s.anchor_y-R.arrow_size/2} L ${s.anchor_x} ${s.anchor_y} L ${s.anchor_x-R.arrow_size} ${s.anchor_y+R.arrow_size/2}"/>
      </svg>
      ${node('focus',0,'Way of Water','Focus project · Lake Zurich show',images.zurich)}
      ${node('bachelor',1,'Bachelor thesis','',images.bachelor,true)}
      ${node('iros',2,'IROS 2026 <span class="roadmap-source">[1]</span>','',images.iros,true)}
      ${node('venice',2,'Time Space Existence 2025','Venice Biennale',images.venice)}
      ${node('prototype',3,'Contact insertion algorithm','Prototype',images.prototype)}
      ${node('semester',4,'Semester thesis','Current work')}
    </div></div>
    <footer class="slide-footer">
      <cite class="slide-reference roadmap-reference">[1] Kamm et al. <a href="${trackingReference.url}" target="_blank" rel="noopener">${trackingReference.title}</a>. ${trackingReference.venue} ${trackingReference.year}.</cite>
      <span class="slide-counter" aria-label="Slide number"><span class="slide-current">01</span><span class="slide-counter-separator"> / </span><span class="slide-total">07</span></span>
    </footer>
    <aside class="notes">
      <p>The Way of Water focus project and the Lake Zurich show are the starting point. The blue photograph shows that project.</p>
      <p>First click: follow the trail to the bachelor thesis, shown with its actual title page.</p>
      <p>Second click: follow the upper branch to the IROS result and its deployment at Time Space Existence 2025, Venice Biennale. The yellow photograph belongs to this deployment. This is research lineage, not a date-scaled timeline; the 2025 show precedes the 2026 publication.</p>
      <p>Third click: follow the other branch from the bachelor thesis to the contact insertion algorithm prototype. The static image is Figure 4.2 of the supplied bachelor report, showing four stages of the same three-robot example. It is not a new numerical run or a benchmark for the current work.</p>
      <p>Fourth click: extend the arrow from the prototype to the semester thesis, the current work. A click during a camera move completes that stop. Left revisits the preceding stop.</p>
      <p>[1] ${trackingReference.authors}. ${trackingReference.title}. ${trackingReference.venue} ${trackingReference.year}. <a href="${trackingReference.url}">${trackingReference.url}</a>.</p>
    </aside>
  </section>`;
}
