import {transitionLabelsFor,transitionLabelColor} from './transition-content.mjs';
import {catalogueLabels,catalogueNotes} from './catalogue-content.mjs';
import {constructionLabels,constructionNotes} from './construction-content.mjs';

export const theoryLabels={
  ...catalogueLabels,
  ...constructionLabels,
  initial:{tex:'(d_0,0)',tone:'near'},terminal:{tex:'r_T',tone:'near'},
  zero:{tex:'0'},unit:{tex:'1'},
  freeCaption:{text:'Free motion'},
  freeTerminal:{tex:'(r_{T,1},r_{T,2})',tone:'near'},
  freeEquation:{tex:String.raw`\bar r(t)=r_0+(r_T-r_0)t^2(3-2t)`},
  clear:{text:'✓ clears the disk',tone:'safe',small:true,mono:true},
  blocked:{text:'× crosses the disk',tone:'reaction',small:true,mono:true},
  near:{text:'near side',tone:'near',small:true},far:{text:'far side',tone:'far',small:true},
  chord:{text:'free motion',tone:'muted',small:true},
  effortCaption:{text:'Relative cost'},
  effortEquation:{tex:String.raw`J_r=\int_0^1\|\ddot r(t)\|^2\,dt`},
  upper:{text:'upper',tone:'near',small:true},
  lowerRoute:{text:'lower route',tone:'far',small:true},
  symmetryMove:{tex:String.raw`r_{T,2}\longrightarrow0`},
  freePiece:{text:'free segment',tone:'near',small:true},
  freeCondition:{tex:String.raw`\|r(t)\|>1`},
  variation:{tex:String.raw`r+\varepsilon\eta`,tone:'variation'},
  variationCaption:{text:'Vary only this free segment'},
  stationary:{tex:String.raw`\delta J_r=0`},
  fourth:{tex:String.raw`r^{(4)}(t)=0`,tone:'near'},
  cubic:{tex:String.raw`r(t)=a+bt+ct^2+dt^3`,tone:'near'},
  velocity:{tex:String.raw`\dot r(t_c)`,tone:'near'},
  tangent:{tex:String.raw`r(t_c)\cdot\dot r(t_c)=0`},
  acceleration:{tex:String.raw`\ddot r(t_c^-)=\ddot r(t_c^+)`},
  accelerationLabel:{tex:String.raw`n_c\cdot\ddot r(t)`,small:true},
  jump:{tex:String.raw`\Delta r^{(3)}=m\,r(t_c)`,tone:'reaction'},
  positive:{tex:String.raw`m>0`,tone:'reaction'},
  jerkLabel:{tex:String.raw`n_c\cdot r^{(3)}(t)`,small:true},
  accelerationTime:{tex:'t_c',small:true},jerkTime:{tex:'t_c',small:true},
  accelerationAxis:{tex:'t',small:true},jerkAxis:{tex:'t',small:true},
  contactTime:{tex:'t_c'},
  reaction:{tex:String.raw`\Delta r^{(3)}`,tone:'reaction'},
  robot1:{tex:'x_1',tone:'robot1'},robot2:{tex:'x_2',tone:'robot2'},
  pairCaption:{text:'Equal and opposite jerk jumps'},
  pairLaw:{tex:String.raw`\Delta x_1^{(3)}=-\Delta x_2^{(3)}`,tone:'reaction'},
  pairNote:{text:'A pairwise contact reaction',small:true,tone:'muted'},
  arcCaption:{text:'Sustained contact'},
  arcEquation:{tex:String.raw`\|r(t)\|=1,\quad t\in[t_a,t_b]`},
  arcDensity:{text:'Reaction distributed over time',small:true,tone:'reaction'},
  arcA:{tex:'t_a',tone:'reaction'},arcB:{tex:'t_b',tone:'reaction'},
  primitiveCubic:{text:'Free cubic',tone:'near',small:true},
  primitivePoint:{text:'Isolated contact',tone:'reaction',small:true},
  primitiveArc:{text:'Boundary arc',tone:'reaction',small:true},
  awayFromContact:{text:'Away from contact',tone:'near',small:true,mono:true},
};

const notes={
  ...catalogueNotes,
  ...constructionNotes,
  domain:[
    'Continue from the final normalized diagram: the disk, grid, allowed endpoint region and coordinate labels stay fixed. Fade out the saved trajectory, then move the endpoint data to a separate teaching example with initial distance d0=sqrt(65)/4 and final endpoint (1.25,1.50). The terminal endpoint moves through the allowed region. No curve or flight cursor is shown while the endpoints change; this is a change of problem data, not a deformation through optimal solutions.',
    'Once the endpoints settle, reveal the entire free cubic between its endpoints, with both endpoint velocities zero and the interpolation factor t²(3−2t) written directly in the formula. The diagram stays static: no moving point or time readout. Reveal the Proposition: if the free motion avoids the open unit disk, it is the unique global minimizer. Tangency is allowed. The condition concerns the whole trajectory, not just its endpoints. Assumptions: two robots, zero initial and final velocities, fixed horizon, prescribed endpoint positions, initial separation greater than R, final separation at least R, squared-acceleration objective and no additional bounds. For any competitor with the same endpoint states, the cost equals the free-cubic cost plus the nonnegative squared-acceleration cost of its correction; equality forces the correction to vanish. Thus a feasible free cubic is uniquely optimal.',
    'Next click changes final endpoint data while the free cubic follows its exact closed formula. There is no flight cursor during this change of problem data. The free motion eventually crosses the open disk. The red portion marks the part inside the disk. Collision avoidance is now necessary. Hold this blocked free motion; the next click advances directly to side selection.',
  ],
  side:[
    'Entry automatically draws two exact, independently checked, two-cubic teaching candidates on opposite sides of the disk over 1.8 seconds, while fading in both side labels and their relative costs. There is no separate empty opening hold. A click during entry completes this reveal. The endpoint positions stay fixed from the preceding blocked free motion. They have the same endpoint states and horizon. All geometry uses saved polynomial coefficients and exact Bézier conversion. The costs are 300 for the near route and 492 for the far route, values of Jr for this normalized teaching example, not benchmark timings or measured vehicle energy.',
    'First click adds the side-selection proposition below the cost comparison and shades the half-plane bounded by the endpoint line on the side away from the disk center. Both routes, their costs and bars remain visible. Off-axis endpoint data have a unique global minimizer, contained in this near side. Assumptions throughout: two robots, zero initial and final velocities, fixed horizon, initial separation greater than R, final separation at least R, squared-acceleration objective, no additional workspace or input bounds. The cost comparison illustrates the result; it is not its proof.',
    'Second click approaches symmetric endpoints at fixed d0 in 1.6 seconds, using 181 saved, checked examples without interpolating coefficients. Hide the side-selection proposition immediately. The cost values and bars follow the same saved pair as the geometry. During the final fifth of the move, fade in only the symmetric-endpoint callout to introduce the limiting case. At symmetry, the bars agree and this callout remains visible. In the chosen plane there are two reflected representatives. In higher dimensions the full minimizer set is the orthogonal orbit fixing the endpoints, not just two trajectories. Once rT reaches the x-axis, the lower route automatically fades over one second, selecting the upper representative for the following analysis. Hold here; the next click advances to the following slide.',
  ],
  cubic:[
    'Keep the selected symmetric trajectory. First click highlights a free interval, strictly away from contact. Second click shows a compact, smooth variation inside that interval. This is a variational test, not another stationary or optimal trajectory; endpoint and contact data stay fixed.',
    'Third click removes the trial variation and reveals the first variation of squared acceleration. The test function and its derivatives vanish at the ends of the selected interval. Twice integrating by parts yields the fourth derivative equal to zero there. Fourth click reveals the resulting cubic polynomial. This statement applies on free intervals, not on a sustained boundary arc.',
  ],
  laws:[
    'First click zooms into the isolated contact while advancing the saved curve to tc=1/2. Tangency means r(tc) dot r-dot(tc)=0. Vector arrows are scaled for legibility, and the tangent is evaluated at the exact contact.',
    'Second click reveals continuous acceleration and its component along the fixed contact normal nc. Third click reveals the jump of the same normal component of jerk. Curves and both plot cursors use one normalized physical clock. Left and right limits are evaluated from adjacent cubics, with a positive outward radial jump. The red arrow is a jump in jerk, not a velocity impulse or a Newtonian impact force.',
    'Fourth click returns to the original website drone geometry with x1=r/2 and x2=−r/2. Replay to the same contact; equal-and-opposite arrows indicate the two jerk jumps. The connector gives the rod-reaction analogy. Both robots, their traces and the clock evaluate the same saved time.',
    'Fifth click changes to a separate saved sustained-contact example. Only its boundary interval is shown, reoriented and normalized to radius one. The circular geometry is exact and the moving point uses its saved physical-time samples. The endpoints ta and tb delimit an interval of contact and the reaction is distributed over that interval. This is an archived illustration of the definition, not a new solve or a morph of the isolated-contact solution.',
    'The final click assembles the primitives on one saved trajectory: isolated contacts, a boundary arc, and free cubics in between. The contact-structure proposition says the active set has finitely many connected components, each an isolated contact or a boundary arc. It applies to a feasible stationary trajectory with a finite nonnegative Radon measure supported on contact and satisfying D⁴r = r μ. This is stronger than a statement about this one diagram. Arc endpoint atoms belong to the arc. The temporal support strip below the diagram distinguishes isolated events from an interval.',
  ],
};
export const sideProposition={
  kind:'Proposition',
  statement:'For off-axis endpoint data,\nthe global minimizer is unique\nand lies on the near side.',
  assumptions:'Two robots\nZero endpoint velocities',
};
// Presentation-level proposition: the unblocked-data consequence stated in
// SICON results/zero_endpoint_velocities.tex, by thm:contact-certificate at mu=0.
// Checked against the current manuscript on 2026-11-03; endpoint-domain.tex is
// byte-identical to that source. No manuscript citation appears on the slide.
export const freeProposition={
  kind:'Proposition',
  lines:['If the free motion','avoids the open unit disk,','it is the','unique global minimizer.'],
  accentFrom:3,
  assumptions:['Two robots','Zero endpoint velocities'],
};
export const contactResults={
  structure:{kind:'Proposition',lines:['The active set has','finitely many connected','components, each an','isolated contact or a','boundary arc.'],accentFrom:3,assumptions:['Stationary trajectory','Nonnegative reaction']},
  catalogue:{kind:'Theorem',lines:['Every selected minimizer','has one of these','eight contact patterns.'],accentFrom:2,assumptions:['Two robots','Zero endpoint velocities']},
};
export const contactResultFor=(kind,stage)=>kind==='laws'&&stage===6?'structure':kind==='catalogue'&&stage===3?'catalogue':null;
export const activeTheoryKinds=['domain','side','construction','catalogue','transitions','mergers','regimes'];
export const phaseFigures=[
  {file:'slice-1p15.svg',alt:'Left phase section at d0 = 1.15, sharing the family legend with the right plot.'},
  {file:'slice-1p343.svg',alt:'Right phase section at d0 = 1.343. The same coordinate scale and shared family legend as the left plot.'},
  {file:'overview-0.svg',alt:'Three-dimensional endpoint coordinates d0, rT1 and rT2, with no transition sheets visible. The cylinder excludes terminal separations below one.'},
  ...Array.from({length:6},(_,index)=>({file:`overview-${index+1}.svg`,alt:`Three-dimensional transition surfaces in endpoint coordinates d0, rT1 and rT2. The first ${index+1} sheets are visible, with their calligraphic S labels in the paper-style legend. The cylinder excludes terminal separations below one.`})),
];
export const phaseFigurePlacement=(theme,index)=>index<2?theme.PHASE_FIGURES.sections[index]:theme.PHASE_FIGURES;
export function theorySlides(theme,math,phaseImages={}){
  return activeTheoryKinds.map((kind,i)=>`<section ${kind==='construction'?'id="contact-construction" ':''}class="slide-template theory-slide" data-theory-kind="${kind}" data-theory-stage="0" aria-label="${['Free motion and blocked endpoint data','Side selection','Free segments, isolated contacts and boundary arcs','Eight contact families','Contact pattern transitions','Contact mergers','Endpoint regime map'][i]}">
    <canvas class="theory-canvas" width="${theme.SLIDE.width*2}" height="${theme.SLIDE.height*2}" role="img"></canvas>
    ${kind==='regimes'?phaseFigures.map(({file,alt},stage)=>{const p=phaseFigurePlacement(theme,stage);return `<img class="phase-snapshot" data-phase-stage="${stage}" style="left:${p.left}px;top:${p.top}px;width:${p.width}px;height:${p.height}px;visibility:hidden" src="${phaseImages[file]??''}" alt="${alt}">`;}).join(''):''}
    ${kind==='regimes'?`<canvas class="phase-overlay" width="${theme.SLIDE.width*2}" height="${theme.SLIDE.height*2}" aria-hidden="true"></canvas>`:''}
    <div class="theory-annotations">${Object.entries(kind==='construction'?constructionLabels:kind==='regimes'?{}:kind==='transitions'||kind==='mergers'?transitionLabelsFor(kind):theoryLabels).map(([key,label])=>`<span class="theory-label tone-${label.tone??'ink'} ${label.small?'theory-small':''} ${label.mono?'theory-mono':''}" data-theory-label="${key}" style="visibility:hidden${label.constructionSize?`;font-size:${theme.CONTACT_CONSTRUCTION[label.constructionSize]}px`:""}${label.transitionSize?`;font-size:${theme.CONTACT_TRANSITIONS[label.transitionSize]}px`:""}${label.sheet?`;color:${transitionLabelColor(label,theme)}`:""}">${label.tex?math(label.tex,false):label.text}</span>`).join('')}</div>
    ${kind==='domain'?`<div class="result-callout theory-free-proposition" style="visibility:hidden" role="note" aria-label="Free-motion optimality proposition"><p class="result-callout-kind">${freeProposition.kind}</p><p class="result-callout-statement">${freeProposition.lines.map((line,i)=>i>=freeProposition.accentFrom?`<span class="result-callout-conclusion">${line}</span>`:line).join('<br>')}</p><p class="result-callout-assumptions">${freeProposition.assumptions.join('<br>')}</p></div>`:''}
    ${kind==='catalogue'?(()=>{const result=contactResults.catalogue;return `<div class="result-callout theory-contact-result" style="visibility:hidden" role="note" aria-label="Eight contact families theorem"><p class="result-callout-kind">${result.kind}</p><p class="result-callout-statement">${result.lines.map((line,i)=>i>=result.accentFrom?`<span class="result-callout-conclusion">${line}</span>`:line).join('<br>')}</p><p class="result-callout-assumptions">${result.assumptions.join('<br>')}</p></div>`;})():''}
    ${kind==='side'?`<div class="result-callout theory-proposition" style="visibility:hidden" role="note" aria-label="Side-selection proposition"><p class="result-callout-kind">${sideProposition.kind}</p><p class="result-callout-statement">For off-axis endpoint data,<br>the global minimizer is unique<br>and <span class="result-callout-conclusion">lies on the near side.</span></p><p class="result-callout-assumptions">${sideProposition.assumptions.replaceAll('\n','<br>')}</p></div>
    <div class="result-callout theory-symmetry" style="visibility:hidden" role="note"><p class="result-callout-kind">Symmetric endpoints</p><p class="result-callout-statement">The reflected routes<br>have equal cost.<br><span class="result-callout-conclusion">Choose the upper one.</span></p><p class="result-callout-assumptions">${sideProposition.assumptions.replaceAll('\n','<br>')}</p></div>
    <div class="theory-costs" style="visibility:hidden"><div class="theory-cost-near">near <span data-cost="near"></span></div><div class="theory-cost-far">far <span data-cost="far"></span></div></div>`:''}
    <footer class="slide-footer"><span class="slide-counter"><span class="slide-current">${i+14}</span><span class="slide-counter-separator"> / </span><span class="slide-total">30</span></span></footer>
    <aside class="notes">${notes[kind].map(p=>`<p>${p}</p>`).join('')}</aside>
  </section>`).join('');
}
