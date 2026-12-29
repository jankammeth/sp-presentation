import {relativeProposition} from './relative-content.mjs';
export const normalizationLabels={
  zero:{tex:'0'},
  radius:{tex:'R'},unit:{tex:'1'},
  start:{tex:'r(0)',tone:'curve'},end:{tex:'r(T)',tone:'curve'},
  scaledStart:{tex:String.raw`\hat r(0)`,tone:'curve'},scaledEnd:{tex:String.raw`\hat r(1)`,tone:'curve'},
  normalizedStart:{tex:'r_0',tone:'curve'},normalizedEnd:{tex:'r_T',tone:'curve'},
  initial:{tex:'(d_0,0)',tone:'curve'},terminal:{tex:'(r_{T,1},r_{T,2})',tone:'curve'},
  reflectionBelow:{tex:'r_{T,2}<0',tone:'reflection-ghost'},
  reflectionAbove:{tex:String.raw`r_{T,2}\geq0`,tone:'reflection-selected'},
  contact:{text:'contact',tone:'contact',size:'caption'},
};
export const normalizationSummary={
  heading:'Normalization',
  steps:[
    {index:'i',text:'Distance',tex:String.raw`\displaystyle r\longmapsto\frac{r}{R}`},
    {index:'ii',text:'Time',tex:String.raw`\displaystyle t\longmapsto\frac{t}{T}\in[0,1]`},
    {index:'iii',text:'Rotation',tex:'r_0=(d_0,0)'},
    {index:'iv',text:'Reflection',tex:String.raw`r_{T,2}\geq 0`},
  ],
  takeaway:'Three parameters',
  parameters:'(d_0,r_{T,1},r_{T,2})',
  bounds:[String.raw`d_0>1,\quad \|r_T\|\geq1,\quad r_{T,2}\geq0`],
};
export function normalizationSlide(theme,math){
  const labels=Object.entries(normalizationLabels).map(([key,label])=>
    `<span class="normalization-label relative-size-${label.size??'label'} tone-${label.tone??'ink'}" data-normalization-label="${key}" style="opacity:0;visibility:hidden">${label.tex?math(label.tex,false):label.text}</span>`).join('');
  return `<section class="slide-template normalization-slide" aria-label="Normalize the planar encounter" data-normalization-stage="planar">
    <canvas class="normalization-canvas" width="${theme.SLIDE.width*2}" height="${theme.SLIDE.height*2}" role="img" aria-label="The same planar relative trajectory before normalization"></canvas>
    <div class="normalization-annotations">${labels}
      <div class="result-callout relative-proposition normalization-proposition" data-normalization-label="proposition" role="note" aria-label="Planarity proposition">
        <p class="result-callout-kind">${relativeProposition.kind}</p>
        <p class="result-callout-statement">${relativeProposition.statement.replaceAll('\n','<br>')}<br><span class="result-callout-conclusion">${relativeProposition.conclusion}</span></p>
        <p class="result-callout-assumptions">${relativeProposition.assumptions.replaceAll('\n','<br>')}</p>
      </div>
    </div>
    <div class="normalization-summary" aria-label="Normalization steps" style="opacity:0;visibility:hidden">
      <h2>${normalizationSummary.heading}</h2>
      <ol type="i">${normalizationSummary.steps.map((step,i)=>`<li data-normalization-step="${i}" style="opacity:0;visibility:hidden"><span class="normalization-step-number" aria-hidden="true">${step.index}.</span><span class="normalization-step-label">${step.text}</span>${step.tex?`<span class="normalization-step-math">${math(step.tex,false)}</span>`:''}</li>`).join('')}</ol>
      <div class="result-callout normalization-takeaway" role="note" aria-label="Three-parameter endpoint space" style="opacity:0;visibility:hidden">
        <p>${normalizationSummary.takeaway.replaceAll('\n','<br>')}</p>
        <div class="normalization-parameters">${math(normalizationSummary.parameters,false)}</div>
        <div class="normalization-bounds">${normalizationSummary.bounds.map(tex=>`<div>${math(tex,false)}</div>`).join('')}</div>
      </div>
    </div>
    <footer class="slide-footer"><span class="slide-counter" aria-label="Slide number"><span class="slide-current">09</span><span class="slide-counter-separator"> / </span><span class="slide-total">09</span></span></footer>
    <aside class="notes">
      <p>Continue from the same planar encounter. The resting endpoint assumptions still apply.</p>
      <p>Entering this slide starts Distance, then Time, and holds after scaling: “We measure distance in units of the required separation and time as a fraction of the transition duration.” The substitutions are r mapped to r/R and t mapped to t/T in [0,1]. Reusing t for normalized time, the normalized trajectory is r-hat(t)=r(T t)/R. A faint coordinate grid appears as a reference for the new length unit. The disk and the entire trajectory scale together until the radius spans one major grid interval. The endpoint labels become r-hat(0) and r-hat(1). Time reparameterization does not change the spatial curve. We now have R=T=1, and can omit the hats.</p>
      <p>The first click starts Rotation: “Additionally we have rotation and reflection invariance. Rotate the initial endpoint onto the positive horizontal axis.” The whole planar picture rotates about the origin in 0.7 seconds, giving r_0=(d_0,0).</p>
      <p>Reflection follows automatically: “Choose the upper half-plane for the final endpoint.” Briefly fade in an exact mirrored copy below the axis, with r_T,2&lt;0 and r_T,2 at least 0 placed to the left of their respective endpoints. The cue fades out after 1.6 seconds. If the final second coordinate is negative, reflect the whole curve across the horizontal axis. This saved example already has a nonnegative final second coordinate, so its curve stays fixed while the mirror illustrates the convention. Both curves use the saved cubic controls under an exact reflection, without an intermediate trajectory. Rotation and reflection preserve distances and squared-acceleration effort.</p>
      <p>The Distance and Time rows appear at 0 and 0.6 seconds, then hold at 1.2 seconds. The next click starts Rotation, followed automatically by Reflection after 0.7 seconds; this cue holds after 2.3 seconds. Earlier rows stay visible. A click during playback finishes only the current cue. The next click reveals the three-parameter summary.</p>
      <p>Final click: “The normalized endpoint space is represented by three parameters: d_0, r_T,1 and r_T,2.” Reveal the blue callout with d_0&gt;1, norm(r_T) at least 1, and r_T,2 at least 0. Shade the allowed final endpoint region above the horizontal axis and outside the open unit disk. Keep the saved trajectory and endpoint labels (d_0,0) and (r_T,1,r_T,2). The shading describes endpoint data, not the full region a trajectory must stay in. Filled and open dots distinguish the initial and final positions. These parameters do not assert that every datum has a unique optimal trajectory. Continuing keeps this normalized diagram in place: fade out the saved trajectory, move the endpoint data with no curve shown, then show the complete free-motion path and reveal its optimality proposition.</p>
    </aside>
  </section>`;
}
