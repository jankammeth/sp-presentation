// Notation checked against tex/rss/sections/02_setup.tex on 2026-10-29.
// The saved five-robot example is illustrative, separate from the fleet benchmark.
export const fleetMath={
  robot:String.raw`x_i`,
  fleet:String.raw`x=(x_1,\ldots,x_N)`,
  number:String.raw`N`, horizon:String.raw`T`,
  timeA:String.raw`t=0`, timeB:String.raw`t=T`,
  start:String.raw`(x(0),\dot{x}(0))=(x_0,\dot{x}_0)`,
  end:String.raw`(x(T),\dot{x}(T))=(x_T,\dot{x}_T)`,
};
export function fleetDiagram(renderMath,{endpoints=true,trajectoryFragment=2}={}){
  const math=key=>renderMath(fleetMath[key],false);
  return `
    <canvas class="fleet-diagram fleet-backdrop" aria-hidden="true"></canvas>
    <svg class="fleet-paths fleet-layer" viewBox="0 0 1600 900" aria-hidden="true">
      <g class="fragment fleet-other-paths" data-fragment-index="${trajectoryFragment}"></g>
      <g class="fragment fleet-single-path" data-fragment-index="${trajectoryFragment}"></g>
    </svg>
    <canvas class="fleet-diagram fleet-robots" role="img" aria-label="Initial and final configurations of five robots. The initial keyframe is grouped by a pale blue ellipse."></canvas>
    <canvas class="fleet-diagram fleet-highlight-drones fragment" data-fragment-index="${trajectoryFragment}" aria-hidden="true"></canvas>
    <span class="fleet-keyframe-name fleet-initial">Initial keyframe</span>
    <span class="fleet-keyframe-name fleet-final">Final keyframe</span>
    <div class="fleet-number fleet-initial">${math('number')}<span>robots</span></div>
    <div class="fragment fleet-time-reveal fleet-layer" data-fragment-index="0">
      <svg class="fleet-axis fleet-layer" viewBox="0 0 1600 900" aria-hidden="true"><path/></svg>
      <span class="fleet-horizon">${math('horizon')}</span>
      <span class="fleet-horizon-caption">time horizon</span>
      <span class="fleet-time fleet-initial">${math('timeA')}</span><span class="fleet-time fleet-final">${math('timeB')}</span>
    </div>
    <div class="fragment fleet-notation fleet-layer" data-fragment-index="${trajectoryFragment}">
      <svg class="fleet-leaders fleet-layer" viewBox="0 0 1600 900" aria-hidden="true"><path class="fleet-trajectory-leader"/></svg>
      <div class="fleet-robot-notation fleet-callout fleet-callout-line">${math('robot')}<span>robot trajectory</span></div>
    </div>
    <div class="fragment fleet-bundle-notation fleet-callout" data-fragment-index="${trajectoryFragment}">
      <div class="fleet-callout-line">${math('fleet')}<span>fleet trajectory</span></div>
    </div>
    ${!endpoints?'':`<div class="fragment fleet-endpoints fleet-callout" data-fragment-index="1">
      <span class="fleet-endpoint-label">Endpoint constraints</span>
      <div class="fleet-endpoint-equations">
        <div class="fleet-endpoint">${math('start')}</div>
        <div class="fleet-endpoint">${math('end')}</div>
      </div>
    </div>`}`;
}
export function fleetSlide(renderMath){
  return `<section class="slide-template fleet-slide" aria-label="Planning between keyframes">
    ${fleetDiagram(renderMath)}
    <footer class="slide-footer"><span class="slide-counter" aria-label="Slide number"><span class="slide-current">01</span><span class="slide-counter-separator"> / </span><span class="slide-total">07</span></span></footer>
    <aside class="notes">
      <p>Let’s make the planning problem more precise. We are given an initial configuration of (N) robots and a final configuration we want them to reach.</p>
      <p>🔵 The robots need to transition in a fixed time horizon T.</p>
      <p>🔵 Hence, we have endpoint constraints for the fleet transition.</p>
      <p>🔵 We call the trajectory of a single robot (x_i) and we collect these into (x), the trajectory of the entire fleet.</p>
      <p>Speaker reference: the first click reveals the time axis, the second reveals the endpoint constraints, and the third draws x_i followed immediately by the remaining paths and the fleet notation x, without another click. The constraints stay visible. The robots stay at their endpoints. The next click enters the planning pipeline.</p>
      <p>This explanatory diagram uses a saved five-robot teaching example. Its exact cubic trajectories undergo a fixed affine projection of state and time. The horizontal progression separates times, not locations on a physical map. Apparent crossings in the projection do not imply collisions. Drawing each line reveals a fixed curve; it is not a time cursor or a trajectory morph. This is not a benchmark or a new solve.</p>
    </aside>
  </section>`;
}
