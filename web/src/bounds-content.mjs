// Internal sources: assets/box-bounds/setup.tex and algorithm.tex.
// Same objective and fleet endpoint notation as the opening planning problem.
export const boundsLabels={
  problem:{tex:String.raw`\begin{aligned}
    \min_x\quad & J[x]=\sum_{i=1}^{N}\int_0^T\!\|\ddot{x}_i(t)\|^2\,\mathrm{d}t\\[1.6em]
    \text{s.t.}\quad & (x(0),\dot{x}(0))=(x_0,\dot{x}_0),\\
    & (x(T),\dot{x}(T))=(x_T,\dot{x}_T).
    \end{aligned}`},
  separation:{tex:String.raw`\|x_i(t)-x_j(t)\|\ge R`},
  position:{tex:String.raw`\underline{x}_i\le x_i(t)\le\overline{x}_i`,size:'bound'},
  velocity:{tex:String.raw`\underline{v}_i\le\dot{x}_i(t)\le\overline{v}_i`,size:'bound'},
  acceleration:{tex:String.raw`\underline{a}_i\le\ddot{x}_i(t)\le\overline{a}_i`,size:'bound'},
  plotPosition:{heading:'Position',tex:String.raw`x_{1,2}`,size:'label'},
  plotVelocity:{heading:'Velocity',tex:String.raw`\dot{x}_{1,1}`,size:'label'},
  plotAcceleration:{heading:'Acceleration',tex:String.raw`\ddot{x}_{1,1}`,size:'label'},
  positionLower:{tex:String.raw`\underline{x}_{1,2}`,size:'tick'},
  positionUpper:{tex:String.raw`\overline{x}_{1,2}`,size:'tick'},
  velocityLower:{tex:String.raw`\underline{v}_{1,1}`,size:'tick'},
  velocityUpper:{tex:String.raw`\overline{v}_{1,1}`,size:'tick'},
  accelerationLower:{tex:String.raw`\underline{a}_{1,1}`,size:'tick'},
  accelerationUpper:{tex:String.raw`\overline{a}_{1,1}`,size:'tick'},
  timeStart:{tex:'0',size:'tick'},
  timeEnd:{tex:'T',size:'tick'},
  timeAxis:{tex:'t',size:'small'},
};
export function boundsSlide(theme,math){
  const B=theme.BOX_BOUNDS;
  return `<section id="box-bounds" class="slide-template bounds-slide" aria-label="Position, velocity and acceleration bounds" data-bounds-cue="bounded-problem">
    <canvas class="sci-canvas" width="3200" height="1800" role="img"></canvas>
    <div class="sci-annotations">${Object.entries(boundsLabels).map(([key,label])=>`<span class="sci-label matching-label${label.heading?' bounds-plot-label':''}" data-bounds-label="${key}" style="visibility:hidden;font-size:${B[`${label.size??'math'}_size`]}px;color:${theme.FOREGROUND};gap:${B.plot_heading_gap}px">${label.heading?`<span class="bounds-plot-heading">${label.heading}</span>`:''}${math(label.tex,false)}</span>`).join('')}</div>
    <footer class="slide-footer"><span class="slide-counter"><span class="slide-current">26</span><span class="slide-counter-separator"> / </span><span class="slide-total">27</span></span></footer>
    <aside class="notes">
      <p>The opening shows the complete fleet problem with componentwise position, velocity and acceleration bounds. Minimize integrated squared acceleration with prescribed endpoint states and continuous pairwise separation. The corridor example is the website’s archived five-robot bounded solution. The left view initially shows its endpoints, not a new unbounded solve. No source solver is run by this presentation.</p>
      <p>Bounds may be infinite where no restriction is imposed. Position and velocity hold for every time; acceleration holds almost everywhere. The narrow strip constrains the blue robot’s center only: it is not a physical obstacle or rotor-clearance corridor. The gray robots are not subject to this position strip. All robots have componentwise velocity and acceleration limits.</p>
      <p>One click replaces the problem with synchronized plots and plays the complete saved flight without intermediate pauses. The position trace is x_{1,2}; velocity and acceleration are the first and second time derivatives of x_{1,1}. Underbars and overbars mark the lower and upper limits, with v and a denoting velocity and acceleration limits. Gray outer regions show values beyond the limits; growing red shading records intervals at a bound. All robots, cursors, trace dots and interval shading use the same physical time.</p>
      <p>The blue robot first follows its lower position boundary, then reaches the velocity plateau. Position support can act at a wall; velocity support can act over a time interval. In the bounded correction, velocity intervals constrain the average velocity (x(b)−x(a))/(b−a). Their multipliers represent constant densities on the interval. The flight continues through release of those bounds and acceleration saturation. Acceleration is projected onto its allowed componentwise interval; a clipped affine acceleration integrates to the saved polynomial pieces. The bounded case therefore changes the unconstrained contact equations.</p>
      <p>Strictly inactive bounds have zero multipliers and need no added support. With active bounds, the method uses bounded correction: fix support times and collision normals, solve a convex subproblem through its dual, remove zero-multiplier supports, and add supports at continuous violations. Collision normals update between solves. This slide plays only the final saved solution, not an invented trace of correction iterates.</p>
      <p>The flight finishes automatically at its saved endpoint. The acceptance label refers to the independently checked archived trajectory: segment endpoints and all real stationary points verify separation and finite componentwise bounds, with endpoint positions and velocities and all plotted bound intervals also checked. The minimum pair separation is 0.42 m to numerical precision. Acceptance has a 10⁻⁶ m separation allowance here and is not a global-optimality guarantee. The example has no timing claim. Position and velocity are continuous; free portions are cubic. Back restores the complete optimization problem; Next during playback completes the flight, and Next from its endpoint advances to the following slide.</p>
    </aside>
  </section>`;
}
