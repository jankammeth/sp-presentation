// Source and numerical checks: assets/sci-chapter/. The current RSS algorithm
// section was checked on 2026-11-03; the shown run needs insertion, not removal.
import {colorMatchingMath} from './matching-content.mjs';
export const insertionFlowLabels={
  empty:{tex:String.raw`c=()`,size:'large_math'},
  systemLhs:{tex:String.raw`F(\htmlClass{matching-variable}{c})=`},
  first:{tex:String.raw`F_{23}(\htmlClass{matching-variable}{c})`},
  second:{tex:String.raw`F_{12}(\htmlClass{matching-variable}{c})`},
  third:{tex:String.raw`F_{13}(\htmlClass{matching-variable}{c})`},
  zero:{tex:String.raw`=0`},
};
export function insertionFlowSlide(theme,math){
  const I=theme.CONTACT_INSERTION;
  return `<section class="slide-template sci-slide insertion-flow-slide" data-sci-kind="insertion" data-insertion-cue="find-first" aria-label="Sequential contact insertion">
    <canvas class="sci-canvas" width="3200" height="1800" role="img"></canvas>
    <div class="sci-annotations">${Object.entries(insertionFlowLabels).map(([key,label])=>`<span class="sci-label matching-label" data-insertion-label="${key}" style="visibility:hidden;font-size:${I[`${label.size??'math'}_size`]}px">${label.tex?colorMatchingMath(math(label.tex,false),I.reaction_color):label.text}</span>`).join('')}</div>
    <footer class="slide-footer"><span class="slide-counter"><span class="slide-current">24</span><span class="slide-counter-separator"> / </span><span class="slide-total">27</span></span></footer>
    <aside class="notes">
      <p>The preceding slide assumed a contact list. How do we find it? Start with no contacts and the unconstrained cubics. This is the saved three-robot teaching example, separate from the five-robot illustration and from timing benchmarks. Entry plays to the selected deepest collision, between robots 2 and 3, with short dwells at the earlier encounters. Its initial zero-distance encounters tie numerically; the archive selects pair 2–3. The robots and the separation cursor share one physical time.</p>
      <p>First click: insert one contact at that violation. Its equation block appears dashed. The trajectories remain the old colliding ones: adding a candidate contact has not yet solved anything. The displayed F(c)=0 is the system to solve, not a claim that the pending state already satisfies it.</p>
      <p>Second click: solve the coupled equation system with the root solver just introduced. The paths bend apart as the new contact opens, settling on the saved one-contact matching solution. As on the website, this is a visual transition between archived states. Intermediate drawings are not root-solver iterates or feasible solutions, and no physical flight clock runs. The separation trace is recomputed from the displayed paths throughout the transition. The new contact block becomes solid. F23 is a vector block for this pair's encounter; all blocks will share the same global contact vector c.</p>
      <p>Third click: check again. Hold the new solution at its saved global minimum; pair 1–2 still violates separation. Intermediate checks do not replay the flight. The Check → Insert → Solve loop is Sequential Contact Insertion. A matched contact does not establish that the other pairs are clear. The check is over continuous time, not just the displayed plot samples.</p>
      <p>Fourth click repeats the loop automatically: add pair 1–2, jointly solve both contacts, and hold at the next saved collision between robots 1 and 3. Fifth click inserts that pair, jointly solves all three contacts, and checks the accepted solution over the complete physical horizon. Physical flight plays only on entry and in this final check. Notice how earlier contacts move along with the bending paths in the final solve. Their plot markers follow the changing times and displayed separations, while hollow old markers and arrows expose the time adjustment. Contacts stay in insertion order in the equation vector, even when chronological order differs.</p>
      <p>The final flight and green plot sweep use the same physical time. Acceptance appears after the sweep reaches T. The archive was independently checked at segment endpoints and all real stationary points of squared pairwise separation, with endpoint states, matching residuals and nonnegative reaction weights also verified. Numerical acceptance uses a 10^-6 m separation allowance here; it is not global optimality. The green sweep illustrates this saved check, not a new solver run or a sampled certificate.</p>
      <p>This saved run needs no removals. In the general algorithm, a negative multiplier triggers contact removal and another match; failed matching or insertion and exhausted resources return unresolved. Position, velocity and acceleration bounds are added later. Next completes a running presenter cue, including its automatic repeat, without skipping that cue's outcome. Back restores the preceding held result. Hidden and blanked playback freezes and resumes; reduced motion uses the same outcomes without animation.</p>
    </aside>
  </section>`;
}
