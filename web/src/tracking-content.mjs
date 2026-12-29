// Original C04 recordings cropped by the explicit importer; no new run.
export const trackingReference = {
  title:'Motion planning for hundreds of floating robots',
  authors:'Jan Kamm, Antonio Terpin, Raffaello D’Andrea, and Aswin Ramachandran',
  url:'https://arxiv.org/abs/2606.09620',
  venue:'IROS',
  year:2026,
};

export function trackingLegendExpressions(metrics){
  return {
    'legend-reference':String.raw`\text{Reference [2]}`,
    'legend-execution':String.raw`\text{Execution}`,
    ...Object.fromEntries(metrics.robots.map((r,i)=>[
      `rmse-${i}`,String.raw`\mathrm{RMSE}_{${i+1}}=${r.rmse_m.toFixed(3)}\,\mathrm{m}`,
    ])),
  };
}

export function trackingExample(figures, metrics, layout, renderMath) {
  const box=layout.spatial.plot;
  const legend=trackingLegendExpressions(metrics);
  return `
  <div class="fragment tracking-example" data-fragment-index="1" role="group" aria-label="Tracking example in simulation" style="--tracking-axes-left:${box.x}px;--tracking-axes-top:${box.y}px;--tracking-axes-right:${layout.spatial.width-box.x-box.width}px;--tracking-axes-center:${box.y+box.height/2}px">
    <div class="tracking-plots">
      <figure class="tracking-spatial" aria-label="Reference trajectories and recorded odometry in equal spatial scale">
        <img src="${figures['spatial-axes']}" alt="Equal-scale spatial axes in meters">
        <canvas class="tracking-path-canvas" role="img" aria-label="Recorded execution paths"></canvas>
        <img class="tracking-reference-paths" src="${figures['reference-paths']}" alt="Dark red planned references for two surface robots, with start/end markers">
        <div class="tracking-legend" aria-label="Trajectory legend">
          <span class="tracking-reference-label" aria-label="Reference [2]"><i class="legend-reference" aria-hidden="true"></i>${renderMath(legend['legend-reference'],false)}</span>
          <span class="tracking-execution-legend" aria-label="Execution"><i class="legend-execution" aria-hidden="true"></i>${renderMath(legend['legend-execution'],false)}</span>
        </div>
      </figure>
    </div>
    <div class="tracking-results">
      <figure class="tracking-error-plot" aria-label="Position error and RMSE in meters">
        <img src="${figures['error-axes']}" alt="Position error axes over 0–${metrics.window_s[1]-metrics.window_s[0]} seconds elapsed">
        <span class="tracking-error-label">Position error [m]</span>
        <canvas class="fragment tracking-error-canvas" data-fragment-index="2" role="img" aria-label="Recorded position errors"></canvas>
        <div class="tracking-rmse-labels tracking-completion" aria-label="Position RMSE over 0–${metrics.window_s[1]-metrics.window_s[0]} seconds elapsed">
          ${metrics.robots.map((robot,i)=>`<span style="--series-dash:var(--tracking-series-${i+1}-dash)" aria-label="Robot ${i+1} RMSE: ${robot.rmse_m.toFixed(3)} meters"><svg class="legend-rmse" viewBox="0 0 26 8" aria-hidden="true"><path d="M 0 4 H 26"/></svg>${renderMath(legend[`rmse-${i}`],false)}</span>`).join('')}
        </div>
      </figure>
    </div>
  </div>`;
}

export function trackingNotes(metrics) {
  return `
    <p>Click 2: move the pipeline to the top and introduce both plot frames, the reference paths and the complete Reference/Execution legend. The position error frame remains empty.</p>
    <p>These are the double-integrator references from the RSS tracking example: two simulated surface robots tracked by an online model predictive controller. We show the selected C04 encounter segment, ${metrics.window_s.join('–')} seconds on the original recording clock, with the displayed time shifted to start at 0 seconds.</p>
    <p>Click 3: animate recorded execution and the error curves together over approximately 1.33 seconds (1.5× the previous playback speed). Dark red denotes planning; solid pale blue denotes execution. Robot 1 has a dark blue solid error curve; robot 2 has a lighter blue dashed error curve. Positions and errors use the same recorded time; the spatial traces are revealed by timestamp, not arc length. A click during playback finishes both plots and immediately enters the encounter slide. Black RMSE guides appear at completion, immediately followed by compact values above the error plot’s top-right edge. Each guide and its legend key use the same solid or dashed pattern as their error curve.</p>
    <p>[2] ${trackingReference.authors}. ${trackingReference.title}. ${trackingReference.venue} ${trackingReference.year}. <a href="${trackingReference.url}">arXiv:2606.09620</a>. The reference trajectories were computed according to this paper.</p>
    <p>The blue paths are recorded estimated positions, not uncertainty bands or independently recorded simulator ground truth. Filled/open dark-red markers show the reference segment's start/end. The displayed horizontal coordinate is x′ = 12 m − x: ticks increase from left to right while both trajectories retain their mirrored left-to-right motion. This affine reflection preserves distances; archived coordinates, errors and recording time are unchanged.</p>
    <p>Errors use the fixed ${metrics.reference_lag_s}-second reference shift: odometry at t minus the received reference at t − ${metrics.reference_lag_s} seconds. The shift was motivated by a lag audit; it does not distinguish acquisition delay from physical tracking delay. The displayed ${metrics.robots[0].rmse_m.toFixed(3)} m and ${metrics.robots[1].rmse_m.toFixed(3)} m values are sample-weighted RMSE over ${metrics.window_s.join('–')} s, recomputed from original odometry/reference samples by the explicit importer. Interpolated boundary points do not enter the statistics. The importer first reproduces the archived full-window metrics.</p>
    <p>The presentation crop preserves the 23 s start and ends at 38 s, shown as 0–15 s elapsed. This includes the closest pass around 9 s elapsed and the later error peak around 14.6 s elapsed. RMSE describes the displayed interval only. This remains a segment of the continuous recording, not a newly initialized experiment. The unmodified ${metrics.source_window_s.join('–')} s source snapshot remains archived.</p>
    <p>This example supports the practical use of these references with feedback in the displayed simulation; it is not a general tracking or robustness guarantee.</p>
    <p>Controller reference: Burmester et al., Constraint-Unified MPC for Over-Actuated Surface Vehicles with Post-Detection Fault Reconfiguration, ISRR 2026. Source configuration does not establish historical disturbance magnitudes; no disturbance-specific claim is made here.</p>
`;
}
