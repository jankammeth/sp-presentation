import {contactSlide} from './contact-content.mjs';

// Internal references live in assets/relative-planarity/provenance.json.
// No manuscript citations are included in the audience slide or speaker notes.
// Both manuscripts classify planar reduction as a proposition.
export const relativeProposition={
  kind:'Proposition',
  statement:'Every globally optimal\nrelative trajectory',
  conclusion:'lies in a plane.',
  assumptions:'Two robots\nZero endpoint velocities',
};
export const relativeLabels={
  exampleCaption:{text:'Relative distance',tone:'muted',size:'caption'},
  constraint:{tex:String.raw`\|r(t)\|\geq R`},
  zero:{tex:'0',size:'label'},
  radius:{tex:'R',size:'label'},
  vector:{tex:'r(t)',tone:'curve',size:'label'},
  start:{tex:'r(0)',tone:'plane',size:'label'},end:{tex:'r(T)',tone:'plane',size:'label'},
  plane:{tex:String.raw`\Pi=\operatorname{span}\{r(0),r(T)\}`,tone:'plane',size:'label'},
  contact:{text:'contact',tone:'contact',size:'caption'},
};
export function relativeSlide(scene,theme,math,{standalone=false,contactEntry=false}={}){
  // Reuse the two figures verbatim, including the existing plot and its labels.
  const contact=contactSlide(scene,theme,math);
  const figures=contact.slice(contact.indexOf('<figure'),contact.indexOf('<footer'));
  const labels=Object.entries(relativeLabels).map(([key,label])=>
    `<span class="relative-label relative-size-${label.size??'math'} tone-${label.tone??'ink'}" data-relative-label="${key}" style="opacity:0;visibility:hidden">${label.tex?math(label.tex,false):contactEntry&&key==='contact'?'Contact':label.text.replaceAll('\n','<br>')}</span>`).join('');
  return `<section class="slide-template relative-slide" aria-label="Relative position, exclusion ball and planar optimal trajectories" data-relative-stage="bridge"${standalone?' data-relative-entry="centered"':''}${contactEntry?' data-relative-sequence="contact"':''}>
    <div class="relative-bridge" aria-hidden="true">${figures}</div>
    <canvas class="relative-canvas" width="${theme.SLIDE.width*2}" height="${theme.SLIDE.height*2}" role="img" aria-label="Relative position, ready to translate the connector to the origin"></canvas>
    <div class="relative-annotations">${labels}
      ${contactEntry?'':`<div class="result-callout relative-proposition" data-relative-label="proposition" style="opacity:0;visibility:hidden" role="note" aria-label="Planarity proposition">
        <p class="result-callout-kind">${relativeProposition.kind}</p>
        <p class="result-callout-statement">${relativeProposition.statement.replaceAll('\n','<br>')}<br><span class="result-callout-conclusion">${relativeProposition.conclusion}</span></p>
        <p class="result-callout-assumptions">${relativeProposition.assumptions.replaceAll('\n','<br>')}</p>
      </div>`}
    </div>
    <footer class="slide-footer"><span class="slide-counter" aria-label="Slide number"><span class="slide-current">06</span><span class="slide-counter-separator"> / </span><span class="slide-total">06</span></span></footer>
    <aside class="notes">${contactEntry?`
      <p>Introduce the two-drone encounter by playing the saved flight forward from its initial positions at t=0. Trails grow behind the drones. As they approach the archived contact, the camera rotates to look orthogonally onto their motion plane. Stop at the exact contact time with the red outlined marker, leader, and tinted Contact callout. The radius-R/2 sphere silhouettes touch in this view; the drones themselves do not collide. The connector is r=x1-x2. Both drones, their exact trails and the connector use the same physical time.</p>
      <p>🔵 Rotate back to the original camera while holding the contact configuration, then finish the forward flight at T. Briefly hold the final positions and fade only the drones, safety envelopes, trails and connector. Keep the heading, frame and grid visible at constant opacity. While the drones are fully hidden, reset to the saved starting configuration and clear the trails. Fade that stationary configuration back in, then run the original relative-motion transition automatically.</p>
      <p>At fixed time zero, translate the starting connector to the origin as the drones fade, keeping its length and direction. Reveal the radius-R exclusion ball and replay the complete relative trajectory from 0 to T, with the original brief contact dwell. The initial-state handoff and relative replay use the semester presentation's timing.</p>
      <p>The tilted plane reveals automatically after the relative replay, with no proposition box or additional click. The frame is centered and slightly wider, with the same geometry scale.</p>
      <p>The curve, endpoints and contact remain fixed during the plane reveal. In this non-collinear example the plane is the span of r(0) and r(T). For collinear endpoints, that formula alone does not determine a plane. Finish with the spatial plane and sphere; there is no face-on disk view.</p>
      <p>A forward click during an animation finishes its current cue, including the automatic plane reveal after the relative replay. Contact remains a separate presenter hold. Back from the plane restores the contact hold; going back from the encounter returns to the setup slide. Re-entry restarts the flight. Pause and hidden tabs freeze the clock. Reduced motion preserves the contact and final plane holds.</p>
    `:`
      <p>${standalone?'Introduce the relative position r = x1 - x2 for two robots. Replay the centered representative x1=r/2, x2=-r/2 from t=0. Keep the original drone geometry, source camera and full relative connector.':'On entry, continue with the same relative trajectory r from the decomposition. Set aside the solved barycentric motion and replay the centered representative x1=r/2, x2=-r/2 from t=0. The relative path, contact and separation are unchanged. Keep the original drone geometry and source camera, and retain the full connector r = x1 - x2. The previous contact plot is not reintroduced.'}</p>
      <p>Continue automatically to the first hold: translate the starting connector to the origin at fixed time zero. Its physical length and direction stay unchanged as the drones and their absolute paths fade. The camera focuses closer only after the drones disappear. The sparse grid shifts to the relative origin and extends toward the viewer, retaining a quiet world xy reference. The gray sphere occludes the grid and uses directional lighting to make its volume clear. The trajectory lies in a different, tilted plane. Show the exclusion ball and trace forward to T, dwelling briefly at its single isolated contact, labeled contact. This teaching example is derived from saved one-contact cubics by a fixed contact-frame affine map, with clearance and stationarity independently checked. It retains a pronounced bend around the ball. Collision avoidance means staying outside the open ball of radius R; the original robot envelopes have radius R/2.</p>
      <p>Second hold: for two robots with zero endpoint velocities, every globally optimal relative trajectory lies in a two-dimensional linear subspace. This is the squared-acceleration problem with a fixed horizon, prescribed endpoint positions, initial separation strictly greater than R and final separation at least R. There are no additional workspace, speed or acceleration constraints. This statement concerns global optima, not arbitrary feasible curves or general multi-robot numerical solutions. The derived numerical teaching example illustrates the geometry; it is not a new solver guarantee.</p>
      <p>The xy grid fades out as the blue tilted plane appears. The sphere occludes the rear portions of the plane; its visible front surface passes across the sphere silhouette. Thin fixed segments from the origin to the r(0) and r(T) endpoint dots are tinted inside the sphere and solid outside, showing the span. The camera lowers slightly during this reveal to show the orientation. It passes through the origin and the non-collinear relative endpoints in this example, so it is their span. With collinear endpoints, that formula alone does not determine a plane; the general statement still guarantees that each global optimum lies in some plane. The trajectory coefficients and world coordinates stay fixed when the plane is revealed.</p>
      <p>Third hold: rotate only the camera until we look straight at the plane. The ball surface fades while its circular section remains as the exclusion disk. The planar view remains free of a grid. The endpoints, curve and contact stay fixed. We can now study the contact geometry in this plane. Use the term relative-position space; velocities are not plotted.</p>
    `}</aside>
  </section>`;
}
