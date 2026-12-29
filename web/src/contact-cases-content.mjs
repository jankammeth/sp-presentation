import {contactResults} from './theory-content.mjs';
export const contactCaseNames=['Isolated contact','Boundary arc'];
export const contactCaseProposition={...contactResults.structure,
  assumptions:['Two robots']};
export function contactCaseLabels(theme,cases){
  const C=theme.CONTACT_CASES,labels=[];
  cases.forEach((row,i)=>{
    const add=(...items)=>labels.push(...items.map(p=>({...p,row:i})));
    const top=C.row_tops[i]+C.plot_offset,bottom=top+C.plot_height;
    const x=t=>C.plot_left+t/row.example.duration*C.plot_width;
    const [low,high]=C.distance_ranges[i],y=d=>top+(high-d)/(high-low)*C.plot_height;
    add(
      {tex:String.raw`\|x_1(t)-x_2(t)\|`,x:C.plot_left,y:C.row_tops[i],align:'left'},
      {tex:'R',x:C.plot_left-C.tick_gap,y:y(1),align:'right'},
      {tex:i===0?'2R':'1.05R',x:C.plot_left-C.tick_gap,y:y(C.distance_ticks[i]),align:'right'},
      {tex:'0',x:x(0),y:bottom+26},
      {tex:'T',x:x(row.example.duration),y:bottom+26},
      {tex:String.raw`\text{Time }t`,x:x(row.example.duration/2),y:bottom+C.time_label_gap},
    );
    if(i===0)add({tex:'t_c',x:x(row.time),y:bottom+26,color:C.heading_color});
    else for(const [j,t] of row.active.arcs[0].entries())add({tex:j?'t_b':'t_a',x:x(t),y:bottom+26,color:C.heading_color});
  });
  return labels;
}
// Internal provenance: current contact laws and prop_contact_structure in both
// manuscripts, checked 2026-11-03. Snapshots: assets/contact-catalogue/contact-
// structure{,-scope}.tex and assets/contact-theory/contact-laws.tex.
export function contactCasesSlide(theme,math,cases){
  const result=contactCaseProposition;
  return `<section class="slide-template contact-cases-slide" id="contact-cases" aria-label="Isolated contact and boundary arc" data-contact-cases-stage="isolated">
    <canvas class="contact-cases-canvas" width="3200" height="1800" role="img"></canvas>
    <div class="contact-cases-labels">${contactCaseLabels(theme,cases).map(p=>`<span data-contact-cases-row="${p.row}" style="left:${p.x}px;top:${p.y}px;transform:translate(${p.align==='left'?'0':p.align==='right'?'-100%':'-50%'},-50%);${p.color?`color:${p.color};`:''}">${math(p.tex,false)}</span>`).join('')}</div>
    <div class="result-callout contact-cases-proposition" role="note" aria-label="Finite contact structure proposition">
      <p class="result-callout-kind">${result.kind}</p><p class="result-callout-statement">${result.lines.map((line,i)=>i>=result.accentFrom?`<span class="result-callout-conclusion">${line}</span>`:line).join('<br>')}</p><p class="result-callout-assumptions">${result.assumptions.join('<br>')}</p>
    </div>
    <footer class="slide-footer"><span class="slide-counter"><span class="slide-current"></span><span class="slide-counter-separator"> / </span><span class="slide-total"></span></span></footer>
    <aside class="notes">
      <p>The upper example attains the minimum separation only at tc. The lower example maintains it on the interval [ta,tb], a boundary arc. The active set is a set of times: a red point above and a red interval below. The upper pair is held at the physical time marked by its plot cursor; the lower pair is held at the interval midpoint. The two examples have different endpoint data and horizons. Their vertical plot scales differ, as shown by the 2R and 1.05R ticks; the lower plot magnifies its small departure from R.</p>
      <p>Entry shows the isolated contact. The first click reveals the boundary arc; the second reveals the proposition. Our stationarity analysis shows that the active set has finitely many connected components, each an isolated contact or a boundary arc. This gives a finite contact structure. Introduce the result here; the free cubic pieces and matching conditions are explained later, when we construct stationary candidates.</p>
      <p>The proposition assumes a feasible H2 relative trajectory and a finite nonnegative Radon measure supported on its active set, satisfying D4r = r mu in the interior. Resting endpoints are not needed for this structural statement. The examples illustrate the two types; they are not its proof. The next click advances to the barycentric decomposition.</p>
      <p>These held teaching examples lift saved relative trajectories to x1=r/2 and x2=-r/2, with a fixed rotation and the original website drone geometry. Cubic traces use exact Bezier conversion. Boundary geometry stays on the exact circle, with physical time evaluated from saved angular states. No solver, trajectory morph or benchmark claim is involved. Continue to the barycentric decomposition to explain why the relative trajectory captures collision avoidance.</p>
    </aside>
  </section>`;
}
