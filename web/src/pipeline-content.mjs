// Adapted from iros-presentation/figures_src/unified-design/planning-tracking.tex.
// Wording follows the user's attached figure and revisions; provenance is in assets/design/.
import {trackingExample, trackingNotes, trackingReference} from './tracking-content.mjs';

export const pipelineReference = {
  title:'Constraint-Unified MPC for Over-Actuated Surface Vehicles with Post-Detection Fault Reconfiguration',
  authors:'Sebastian Burmester, Ruiheng Jiang, Noa Sendlhofer, Raffaello D’Andrea, and Aswin Ramachandran',
  url:'https://arxiv.org/abs/2609.21046',
  venue:'ISRR',
  year:2026,
};

export function pipelineSlide(figures, metrics, layout, renderMath, style) {
  const trackingLeft=style.tracking_left,trackingRight=trackingLeft+270,trackingCenter=trackingLeft+135;
  return `
<section class="slide-template pipeline-slide" aria-label="Planning and tracking">
  <div class="pipeline-diagram" role="group" aria-label="Offline planning followed by online tracking and execution">
    <div class="pipeline-zone zone-offline" aria-hidden="true"></div>
    <span class="pipeline-phase phase-offline">Offline</span>
    <div class="pipeline-block block-planning">Planning</div>
    <span class="pipeline-description description-planning">simplified model</span>

    <div class="fragment pipeline-online" data-fragment-index="0" role="group" aria-label="Online tracking and execution">
      <div class="pipeline-zone zone-online" aria-hidden="true"></div>
      <span class="pipeline-phase phase-online">Online</span>
      <svg class="pipeline-wires" viewBox="0 0 1472 270" preserveAspectRatio="none" aria-hidden="true">
        <defs><marker id="pipeline-arrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M 0 0 L 8 4 L 0 8 Z"/></marker></defs>
        <path class="wire" d="M 294 180 H ${trackingLeft}" marker-end="url(#pipeline-arrow)"/>
        <path class="wire" d="M ${trackingRight} 180 H 1160" marker-end="url(#pipeline-arrow)"/>
      </svg>
      <div class="pipeline-block block-tracking">Tracking (MPC)</div>
      <div class="pipeline-block block-execution">Execution</div>
      <span class="pipeline-description description-tracking">3-DOF model [1]</span>
      <span class="pipeline-description description-execution">simulation / real world</span>
      <span class="pipeline-signal signal-reference">reference</span>
      <span class="pipeline-signal signal-control">control input</span>
    </div>

    <div class="fragment pipeline-feedback" data-fragment-index="0" role="group" aria-label="Estimator closes the feedback loop">
      <svg class="pipeline-wires" viewBox="0 0 1472 270" preserveAspectRatio="none" aria-hidden="true">
        <path class="wire" d="M 1295 148 V 74 H 1102" marker-end="url(#pipeline-arrow)"/>
        <path class="wire" d="M 832 74 H ${trackingCenter} V 148" marker-end="url(#pipeline-arrow)"/>
      </svg>
      <div class="pipeline-block block-estimator">Estimator</div>
    </div>
  </div>
  ${trackingExample(figures, metrics, layout, renderMath)}
  <footer class="slide-footer">
    <div class="pipeline-references">
      <cite class="slide-reference pipeline-reference">[1] Burmester et al. <a href="${pipelineReference.url}" target="_blank" rel="noopener">${pipelineReference.title}</a>. ${pipelineReference.venue} ${pipelineReference.year}.</cite>
      <cite class="slide-reference pipeline-reference">[2] Kamm et al. <a href="${trackingReference.url}" target="_blank" rel="noopener">${trackingReference.title}</a>. ${trackingReference.venue} ${trackingReference.year}.</cite>
    </div>
    <span class="slide-counter" aria-label="Slide number"><span class="slide-current">01</span><span class="slide-counter-separator"> / </span><span class="slide-total">02</span></span>
  </footer>
  <aside class="notes">
    <p>Initially, only the offline planning panel is visible. We compute the reference motion offline using a simplified model.</p>
    <p>Click once: reveal the complete online panel, including the estimator, feedback path and controller reference. During execution, tracking uses model predictive control with a 3-DOF model to turn the reference into the control input. Execution can be in simulation or the real world.</p>
    <p>The estimator feeds the execution state back to tracking. The controller uses the estimated state to follow the reference and respond to deviations.</p>
    <p>[1] ${pipelineReference.authors}. ${pipelineReference.title}. ${pipelineReference.venue} ${pipelineReference.year}. <a href="${pipelineReference.url}">arXiv:2609.21046</a>. The paper supplies the tracking controller and surface-vehicle model, while offline planning uses a simplified model. The upcoming plots show a separate simulation example.</p>
    ${trackingNotes(metrics)}
    <p>Next: go directly to the two-robot encounter, with the planning objective and endpoint conditions visible beside it.</p>
  </aside>
</section>`;
}
