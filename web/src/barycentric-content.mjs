// Internal provenance only: assets/barycentric/. No manuscript citations on slides.
export const barycentricLabels={
  frameCaption:{text:'Barycenter-relative decomposition',size:'caption',tone:'muted'},
  startTime:{tex:'t=0',size:'small'},endTime:{tex:'t=T',size:'small'},
  legendCommon:{tex:'b(t)',size:'small'},
  legendRelative:{tex:'r(t)',size:'small'},
  legendTrajectory:{tex:'x_i(t)',size:'small'},
  decompositionHeading:{text:'Decomposition',size:'caption',tone:'muted'},
  commonDefinition:{tex:String.raw`\htmlClass{barycentric-term-common}{b(t)}=\tfrac12\bigl(x_1(t)+x_2(t)\bigr)`},
  relativeDefinition:{tex:String.raw`r(t)=x_1(t)-x_2(t)`},
  reconstructionHeading:{text:'Reconstruction',size:'caption',tone:'muted'},
  reconstruction:{tex:String.raw`\htmlClass{barycentric-term-trajectory}{x_{1,2}(t)}=\htmlClass{barycentric-term-common}{b(t)}\htmlClass{barycentric-term-relative}{\pm\tfrac12r(t)}`},
  costHeading:{text:'Orthogonal cost split',size:'caption',tone:'muted'},
  costDecomposition:{tex:String.raw`J=2\int_0^T\!\|\ddot b(t)\|^2\,\mathrm{d}t+\tfrac12\int_0^T\!\|\ddot r(t)\|^2\,\mathrm{d}t`,size:'cost'},
  constraint:{tex:String.raw`\mathrm{s.t.}\quad\|r(t)\|\ge R`,size:'cost'},
  commonPart:{text:'barycentric part',size:'callout'},
  relativePart:{text:'relative part',size:'callout'},
};
// Used by static previews; the live animation updates the same SVG groups.
export function colorBarycentricMath(svg,colours){
  return svg.replace(/<g class=(['"])barycentric-term-(common|trajectory|relative)\1>/g,
    (_,quote,role)=>`<g class="barycentric-term-${role}" fill="${colours[role]??'currentColor'}">`);
}
export function barycentricSlide(theme,math){
  return `<section class="slide-template barycentric-slide" aria-label="Orthogonal barycentric decomposition" data-barycentric-stage="keyframes">
    <canvas class="barycentric-canvas" width="${theme.SLIDE.width*2}" height="${theme.SLIDE.height*2}" role="img" aria-label="Two robot trajectories decompose into their barycenter b and one relative trajectory r"></canvas>
    <div class="barycentric-annotations">${Object.entries(barycentricLabels).map(([key,label])=>`<span class="barycentric-label barycentric-${label.size??'math'} tone-${label.tone??'ink'}" data-barycentric-label="${key}" style="visibility:hidden">${label.tex?math(label.tex,false):label.text}</span>`).join('')}</div>
    <footer class="slide-footer"><span class="slide-counter"><span class="slide-current">10</span><span class="slide-counter-separator"> / </span><span class="slide-total">24</span></span></footer>
    <aside class="notes">
      <p>The difficulty of the collision avoidance problem relies entirely in the relative motion.</p>
      <p>Entering the slide immediately runs both trajectories from the two robots' initial configurations, then leaves their paths in neutral gray. Decomposition starts automatically as soon as this replay finishes, then holds. One click introduces Reconstruction and plays both robot passes. All motion uses synchronized physical time.</p>
      <p>The animation frame matches the preceding contact slide. Its bottom-right legend identifies b(t) with a dotted yellow line, r(t) with a dotted green line, and x_i(t) with a solid blue line. Decomposition and Reconstruction are monospace headings over the two fixed equation groups. Equations are neutral at presenter holds. The green attached segment is the signed half of r appearing in the reconstruction identity.</p>
      <p>After the initial replay, the dotted yellow barycenter b=(x1+x2)/2 plays automatically and both definitions, b=(x1+x2)/2 and r=x1-x2, appear together under Decomposition. Its b(t) term is yellow during this replay, then returns to neutral. With resting endpoints, its optimal motion is a straight segment with cubic timing.</p>
      <p>After the barycenter replay finishes, click to introduce the compact identity x_{1,2}=b plus or minus r/2 under Reconstruction and start the first pass. During both reconstruction passes, the identity colors x_{1,2} blue, b yellow, and the signed half-vector green. Attach half of r to the moving barycenter to reconstruct the first blue trajectory: x1=b+r/2. The absolute robot, barycenter and displacement all use the same physical time.</p>
      <p>The second pass starts automatically when the first finishes, with a fresh replay from zero. Attach minus half of the same relative vector to the barycenter to reconstruct x2=b-r/2. The first absolute path returns to neutral gray. Definitions and the reconstruction identity stay visible in their original positions. Hold after both passes.</p>
      <p>The next click, at any point during or after reconstruction, reveals the orthogonal squared-acceleration cost and its adjacent s.t. norm(r(t)) at least R condition together without pausing, restarting or skipping the motion. A soft yellow background identifies the barycentric cost. One soft green background groups the relative cost with its collision constraint. The matching barycentric part and relative part labels sit below their formula groups, using stronger background tints and thin matching outlines for visibility. The two costs separate, and the collision constraint involves only r. The barycenter is the unique cubic Hermite interpolant fixed by its endpoint states. This split assumes a fixed horizon and no additional workspace, velocity or acceleration bounds. Orthogonality is in the two-robot trajectory space; the spatial displacement arrows need not form a right angle. All earlier equations remain visible through the final hold.</p>
      <p>Once the cost is revealed, another click finishes any remaining animation; a click from the final hold advances. Back hides the cost while preserving ongoing motion, then returns to the decomposition hold, then to the preceding slide. Returning from the next slide shows the final hold. Number jumps restart the automatic entry sequence. A click during entry finishes decomposition; the following click starts reconstruction. Reduced motion shows completed decomposition immediately and preserves separate reconstruction and cost clicks. Presentation pause and hidden tabs freeze both clocks, which resume together.</p>
      <p>Continue with this same relative trajectory on the next slide. Set aside the solved common motion and replay the centered representative x1=r/2, x2=-r/2. The relative path and its contact do not change.</p>
    </aside>
  </section>`;
}
