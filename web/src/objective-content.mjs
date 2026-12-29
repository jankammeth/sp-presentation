import {boundsLabels} from './bounds-content.mjs';

// RSS continuous problem; IROS grid and normalized half-plane notation, with x
// retained by author request. See assets/data/scp-notation-provenance.json.
// Author-requested line-for-line discretization: integral -> sampled sum,
// t -> k, T -> K. The displayed cost is a quadrature approximation; the archive
// retains its exact cubic energy. Dynamics remain implicit in the trajectory.
// Endpoint equalities use the fleet vector x; pairwise separation still uses x_i.
// The model is visible on entry; the first cue hides it and reveals the cost.
export const objectiveCues={model:0,cost:0,endpoints:1,bounds:2,collision:0};

// Reuse the exact componentwise bounds from the later bounded-planning slide.
const boxConstraints=String.raw`\begin{aligned}${['position','velocity','acceleration']
  .map(key=>String.raw`&\htmlClass{term-box-constraints}{${boundsLabels[key].tex}}`).join(String.raw`\\`)}\end{aligned}`;

export const planningProblem = String.raw`\begin{aligned}
  \htmlClass{objective-ink}{\min_x\quad}
    & \htmlClass{objective-ink term-objective}{J[x]=\sum_{i=1}^{N}\int_0^T\!\htmlClass{term-cost}{\|\htmlClass{term-model}{\ddot{x}_i(t)}\|^2}\,\mathrm{d}t}
  \\[1.6em]
  \htmlClass{term-endpoints}{\text{s.t.}}\quad
    & \htmlClass{term-endpoints term-endpoint-equations}{(x(0),\dot{x}(0))=\htmlClass{endpoint-data}{(x_0,\dot{x}_0)},}
  \\
    & \htmlClass{term-endpoints term-endpoint-equations}{(x(T),\dot{x}(T))=\htmlClass{endpoint-data}{(x_T,\dot{x}_T)}.}
\end{aligned}`;

export const discreteProblem = String.raw`\begin{aligned}
  \htmlClass{objective-ink}{\min_x\quad}
    & \htmlClass{objective-ink term-objective}{J_h[x]=h\sum_{i=1}^{N}\sum_{k=0}^{K-1}\|\ddot{x}_i[k]\|^2}
  \\[1.6em]
  \text{s.t.}\quad
    & (x[0],\dot{x}[0])=\htmlClass{endpoint-data}{(x_0,\dot{x}_0)},
  \\
    & (x[K],\dot{x}[K])=\htmlClass{endpoint-data}{(x_T,\dot{x}_T)}.
\end{aligned}`;

export const discreteCollision=String.raw`\htmlClass{term-constraint}{\|x_i[k]-x_j[k]\|\ge R}`;
export const linearizedCollision=String.raw`\htmlClass{term-constraint}{\hat n_{ij}[k]^\top\bigl(x_i[k]-x_j[k]\bigr)\ge R}`;

function collisionCallout(linearized=false){
  return `<svg class="callout-leaders" aria-hidden="true"></svg>
    <span class="equation-callout collision-callout tone-constraint" data-target="term-constraint" data-style="wash" data-tone="constraint" data-placement="right">Collision constraints <span class="callout-qualifier">(${linearized?'linearized':'nonconvex'})</span></span>`;
}

/** Website-card labels inside the scene frame. The bottom-left stage follows the
 * presenter cues; SCP converges on the time grid, so it never claims collision-free.
 */
export function sceneLabels(stage={symbol:'×',text:'Colliding',state:'collision'}){
  return `<span class="scene-label scene-title" aria-hidden="true">Unconstrained encounter</span>
      <span class="scene-label scene-method" aria-hidden="true">Sequential convex programming (SCP)</span>
      <span class="scene-label scene-stage" data-state="${stage.state}" aria-hidden="true"><span class="stage-symbol">${stage.symbol}</span><span class="stage-text">${stage.text}</span></span>`;
}

export function objectiveSlide(renderMath, scene, extraNotes='') {
  const math=(source,display=false)=>renderMath(source,display);
  const footer=`<footer class="slide-footer"><span class="slide-counter" aria-label="Slide number"><span class="slide-current"></span><span class="slide-counter-separator"> / </span><span class="slide-total"></span></span></footer>`;
  const encounterScene=()=>`<figure class="collision-scene scene-frame" data-scene="encounter" aria-label="Unconstrained two-robot encounter">
      <canvas width="${scene.width}" height="${scene.height}" role="img" aria-label="Unconstrained two-robot encounter, ready to play"></canvas>
      ${sceneLabels()}
    </figure>`;
  return `
<section id="planning-problem" class="slide-template objective-slide" aria-label="Planning problem">
  <div class="objective-layout">
    <div aria-hidden="true"></div>
    ${objectiveProblem(math,{collision:false,discrete:false})}
  </div>
  ${footer}
  <aside class="notes">
    <p>Begin with the optimization problem centered, the position, velocity and acceleration bounds already visible, and the double-integrator model highlighted. Three successive clicks identify the squared-acceleration cost, endpoint constraints and box constraints, one blue callout at a time. Continuous-time and the Hiragino Optimization problem heading remain visible. The unknown x is the fleet of position trajectories over a fixed horizon T. On the next click the box constraints and their callout disappear, the remaining problem moves right, and the two-robot encounter begins.</p>
    <p>We also impose box constraints on position, velocity, and acceleration, but set them aside for now and return to them later.</p>
    <p>The objective J[x] integrates squared acceleration over all robots. For the double-integrator model this is quadratic control effort. It does not directly penalize jerk and is not a calibrated model of battery energy. The endpoint equalities use the fleet vector x=(x_1,...,x_N) and fleet boundary data x_0, x_T, with general velocities, so no agent quantifier is needed on those equalities.</p>
  </aside>
</section>
<section id="planning-collision" class="slide-template objective-slide encounter-slide" aria-label="Collision constraints">
  <span class="encounter-cue" aria-hidden="true"></span>
  <div class="objective-layout">
    <div aria-hidden="true"></div>
    ${encounterScene()}
    ${objectiveProblem(math,{intro:false,discrete:false,collisionFragment:objectiveCues.collision})}
  </div>
  ${footer}
  <aside class="notes">
    <p>Entering this slide moves the problem right and starts the two-robot encounter. Click, Space or a forward arrow during playback finishes the flight at the collision pose and immediately adds the collision constraint for every pair and all times in [0,T]. The red callout reads Collision constraints (nonconvex). Pair and time quantifiers are omitted from the slide; the constraint still applies to every pair over the full horizon. Natural playback still holds at collision until the next click reveals the constraint. Left hides the constraint; another Left returns to the centered box constraints and their callout. Re-entering the encounter replays it from the start.</p>
    <p>The moving scene uses the archived teaching example's free trajectories, original website drone geometry, radius-R/2 envelopes and camera rotation toward an overhead collision view. Playback is 1.25 times the original speed, with the same physical-time camera law. The original close scale is retained. The scene draws across the slide without the inner rectangular crop; its grid may extend beyond the slide edges. This example has resting endpoints; the displayed general endpoint notation remains unchanged. The envelopes represent the separation requirement, not the physical rotor radius. No solver or benchmark run is performed. The next slide continues from this exact pose into SCP: entering discretizes, and the next click linearizes and automatically runs the archived updates.</p>
  </aside>
</section>
<section id="planning-scp" class="slide-template objective-slide planning-scp-slide" aria-label="Sequential convex programming">
  <span class="encounter-cue visible" aria-hidden="true"></span>
  <div class="objective-layout">
    <div aria-hidden="true"></div>
    ${encounterScene()}
    ${objectiveProblem(math,{intro:false})}
  </div>
  ${footer}
  <aside class="notes">${extraNotes}</aside>
</section>`;
}

/** Shared equations keep the three navigation stops visually continuous. */
export function objectiveProblem(math,{intro=true,collision=true,discrete=true,collisionFragment=null}={}){
  return `
    <div class="objective-problem" data-problem-mode="continuous" aria-label="Continuous-time planning problem">
      <div class="problem-header"><span class="problem-time-label">Continuous-time</span><span class="problem-grid" aria-hidden="true">${math(String.raw`K=T/h,\quad t_k=kh`)}</span></div>
      <h2 class="problem-title">Optimization problem</h2>
      <div class="problem-variant" data-problem-variant="continuous" data-active="true">
      <div class="problem-equations equation-composition intro-composition">
        <div class="problem-math">${math(planningProblem,true)}</div>
        ${!intro?'':`<div class="problem-math intro-box-constraints">${math(boxConstraints,true)}</div>`}
        ${!intro?'':`<svg class="callout-leaders" aria-hidden="true"></svg>
        <span class="equation-callout intro-callout fragment fade-out tone-model" data-fragment-index="${objectiveCues.model}" data-target="term-model" data-style="wash" data-tone="model" data-placement="right">Double integrator<span class="callout-math">${math(String.raw`\ddot{x}_i(t)=u_i(t)`)}</span></span>
        <span class="equation-callout intro-callout fragment current-visible tone-objective" data-fragment-index="${objectiveCues.cost}" data-target="term-objective" data-style="wash" data-tone="objective" data-placement="right">Minimize squared acceleration</span>
        <span class="equation-callout intro-callout fragment current-visible tone-endpoints" data-fragment-index="${objectiveCues.endpoints}" data-target="term-endpoint-equations" data-style="wash" data-tone="endpoints" data-placement="right">Endpoint constraints</span>
        <span class="equation-callout intro-callout fragment current-visible tone-endpoints" data-fragment-index="${objectiveCues.bounds}" data-target="term-box-constraints" data-style="wash" data-tone="endpoints" data-placement="right">Box constraints</span>`}
      </div>
      ${!collision?'':`<div class="objective-supplement">
        <div class="${collisionFragment===null?'':'fragment '}collision-condition"${collisionFragment===null?'':` data-fragment-index="${collisionFragment}"`}>
          <div class="equation-composition collision-composition">
            <div class="problem-math">${math(String.raw`\htmlClass{term-constraint}{\|x_i(t)-x_j(t)\|\ge R}`,true)}</div>
            ${collisionCallout()}
          </div>
        </div>
      </div>`}
      </div>
      ${!discrete?'':`<div class="problem-variant" data-problem-variant="discrete" data-active="false" aria-hidden="true">
        <div class="problem-math">${math(discreteProblem,true)}</div>
        <div class="discrete-constraint">
          <div class="constraint-swap">
            <div class="equation-composition collision-composition" data-collision-variant="discrete" data-active="false" aria-hidden="true"><div class="problem-math">${math(discreteCollision,true)}</div>${collisionCallout()}</div>
            <div class="equation-composition collision-composition" data-collision-variant="linearized" data-active="false" aria-hidden="true"><div class="problem-math">${math(linearizedCollision,true)}</div>${collisionCallout(true)}</div>
          </div>
        </div>
      </div>`}
    </div>`;
}
