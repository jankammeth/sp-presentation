// Internal source: assets/sci-chapter/fleet-construction.tex, Contact variables
// and Matching conditions; byte-identical to the current MP manuscript checked
// 2026-11-03. Current RSS sections 03_contacts and 04_algorithm were also read:
// the unbounded matching system uses damped Newton; bounded correction is later.
export const matchingLabels={
  optimizationLabel:{text:'Infinite-dimensional optimization',size:'label'},
  optimization:{tex:String.raw`\min_{x(\cdot)}\ J[x]`,size:'hero'},
  rootLabel:{text:'Finite-dimensional equation system',size:'label'},
  root:{tex:String.raw`F(\htmlClass{matching-variable}{c})=0`,size:'hero'},
};
export function colorMatchingMath(svg,color){
  return svg.replace(/<g class=(["'])matching-variable\1>/g,`<g class="matching-variable" fill="${color}">`);
}
export function matchingMarkup(theme,math){
  const M=theme.MATCHING_SYSTEM,colors={ink:theme.FOREGROUND,muted:theme.MUTED,blue:theme.ROBOT_COLORS[0],reaction:M.variable_color};
  return Object.entries(matchingLabels).map(([key,label])=>`<span class="sci-label matching-label${label.mono?' matching-mono':''}" data-matching-label="${key}" style="visibility:hidden;font-size:${M[`${label.size??'math'}_size`]}px;color:${colors[label.tone??'ink']}">${label.tex?colorMatchingMath(math(label.tex,false),M.variable_color):label.text}</span>`).join('');
}
export const matchingNotes=[
  'After the flight finishes, one click reveals both reduction boxes below the interaction graph, collecting the contact and matching conditions into F(c)=0. The graph, completed flight and minimum-separation plot remain visible together. Robot 4 shares one trajectory between its encounters with robots 1 and 3. Adjusting that trajectory affects both encounters, so their conditions must be solved together. The eight graph edges are historical encounters, not simultaneous contacts.',
  'This step assumes a contact list. The unknown vector c contains contact times, normals, relative velocities, reaction weights, and the remaining independent junction states. Contact pairs and their time order are prescribed; the times themselves are unknown. Cubic Hermite reconstruction incorporates endpoint states and continuous position and velocity. F enforces contact geometry, tangency, acceleration continuity, and radial jerk jumps.',
  'The analytical characterization fixes the motion between contacts. For a prescribed finite contact pattern, only finitely many contact parameters remain unknown. The original infinite-dimensional trajectory optimization problem therefore reduces to a finite-dimensional system of stationarity equations. The notation x(.) emphasizes that the original unknown is an entire trajectory function. Endpoint and separation constraints are those introduced earlier. The callout reads from top to bottom, from trajectory optimization to the finite equation system. The unbounded matching step uses damped Newton iteration; measured speed comes later.',
  'A root is a stationary candidate in the finite isolated-contact representation. Endpoint, residual, multiplier-sign, and continuous-separation checks are still required. Moving sustained contact is approximated by point-contact clusters; box bounds come later. The next slide shows how Sequential Contact Insertion finds and adjusts the assumed contact list.',
];
