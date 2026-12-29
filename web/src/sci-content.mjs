// Source statements and numerical provenance are snapshotted by import_sci_chapter.py.
import {matchingMarkup,matchingNotes} from './matching-content.mjs';
import {insertionFlowSlide} from './insertion-flow-content.mjs';
export const arcToleranceTex=exponent=>String.raw`\varepsilon_{\mathrm{tol}}=10^{${exponent}}`;
export const sciLabelSize=(label,theme)=>label.size==='scene'?theme.SCENE_FRAME.label_size:label.size==='control'?theme.SCI_CHAPTER.control_math_size:label.small?theme.SCI_CHAPTER.small_size:label.tex?theme.SCI_CHAPTER.math_size:theme.SCI_CHAPTER.label_size;
export const sciLabels={
  tolerance:{text:'Separation tolerance',size:'scene',mono:true,tone:'muted'},
  gap:{tex:String.raw`\|r(t)\|-R`,size:'control'},
  ...Object.fromEntries([-3,-4,-5,-6,-7].map((exponent,i)=>[`arcErrorTick${i}`,{tex:`-10^{${exponent}}`,small:true,tone:'muted'}])),
  isolated:{text:'One pairwise encounter',small:true,tone:'reaction'},
  cubicBefore:{text:'cubic',tone:'blue'},cubicAfter:{text:'cubic',tone:'blue'},
  contactConditions:{text:'Contact and matching',small:true},
  tangency:{tex:String.raw`\|r\|=R,\quad r\cdot\dot r=0`},
  acceleration:{tex:String.raw`\Delta\ddot x_i=0`},
  jerk:{tex:String.raw`\begin{aligned}\Delta x_p^{(3)}&=mRn\\\Delta x_q^{(3)}&=-mRn\end{aligned}`,tone:'reaction'},
  blockOne:{tex:String.raw`F_{12}=0`},blockTwo:{tex:String.raw`F_{23}=0`},
  shared:{text:'Robot 2 belongs to both encounters',tone:'reaction'},
  sharedStates:{text:'Shared trajectory · shared states',small:true,tone:'reaction'},
  joint:{text:'One coupled system'},
  coupled:{tex:String.raw`\begin{aligned}F_{12}(c_{12},c_{23})&=0\\[8pt]F_{23}(c_{12},c_{23})&=0\end{aligned}`},
  reconstruction:{tex:String.raw`c\ \longmapsto\ x(t)`,tone:'blue'},
  reconstructionCaption:{text:'Cubic reconstruction',small:true},
  missing:{text:'Which encounters are missing?',small:true},
  free:{text:'Unconstrained cubics'},freeEquation:{tex:String.raw`x=x^{\mathrm H}`},
  deepest:{text:'Find the deepest collision',tone:'reaction'},
  insert:{text:'Insert one contact',tone:'reaction'},
  match:{text:'Match all contacts together'},
  check:{text:'Check separation again'},
  accepted:{text:'The separation check passes',tone:'safe'},
  sciName:{text:'Sequential Contact Insertion'},
  matchingSystem:{tex:String.raw`F(c)=0`},
  minimum:{tex:String.raw`\min_{i<j,\,t}\|x_i(t)-x_j(t)\|`,small:true},
};
const notes={
  arc:[
    'The slide opens directly on the saved cubic approximation, tolerance controls and separation-error panel, at fixed endpoint states and R=2.2 m. The spatial picture is rotated by pi for readability, without changing data. Green shows the approximation and red dots mark isolated contacts.',
    'On entry, the recorded absolute separation tolerances 10^-3, 10^-5 and 10^-6 m play automatically, with respectively 2, 4 and 9 isolated contacts. Contact dots, the bottom-left contact count and cubic trajectories change together, while the caption Boundary arc approximation stays fixed. A muted red background moves between the epsilon_tol choices to mark the displayed setting. The three tolerance controls also permit direct comparison at a static hold. These are separate saved matching solutions at the same boundary data. Replacing a curve changes the numerical solution; it does not show physical flight or an intermediate solved trajectory.',
    'The right plot uses a static snapshot for each approximation, switching directly after each 1.5-second display. Each snapshot shows the actual separation error in meters, including all saved between-contact minima; meter suffixes are omitted from the visible heading and controls. Its linear vertical scale follows the selected tolerance: zero and the negative tolerance line stay at the same heights in all three settings. The region below the tolerance is muted red, and the negative tick gives the current tolerance in meters. Green denotes the saved cubic approximation and red dots mark contact times. The muted monospace tolerance heading aligns with the Boundary arc approximation heading, and the full plot including time labels aligns with the scene-frame bottom.',
    'A curved bracket singles out the sustained-contact region and connects it to the magnified separation-error panel. The full spatial figure and center dot stay fixed throughout, inside the muted scene frame with its inset monospace label. Playback ends on the nine-contact approximation; the next click advances to the coupled fleet, with no additional zoom cue. A click during playback finishes the sequence. Back revisits the completed approximation settings, then returns to the preceding slide. Reduced motion skips directly to the final hold. A finite cluster approximates the moving boundary arc within a prescribed tolerance; it does not exactly trace the circle. This illustrates numerical approximation, not a claim that this algorithm satisfies a global-convergence theorem. Such theorems for globally solved fixed-instant relaxations have additional assumptions.',
  ],
  coupling:[
    'We have characterized two robots. A fleet couples many such two-robot interactions through shared robot trajectories. On entry, the complete saved five-robot flight plays automatically. It briefly dwells at each of the eight exact contact times, then holds at the final configuration. Contact means the prescribed minimum separation is attained, not a physical collision.',
    'The first pair is robots 1 and 4; the next pair is robots 3 and 4. Point to robot 4: one trajectory participates in both encounters, so the pair problems cannot be solved independently and spliced together. Both the physical scene and the interaction diagram use the same robot numbers and colors. Red outlines and a red edge identify the current pair; retained edges show past interactions, not simultaneous contacts.',
    'The bottom timeline shows minimum pairwise separation, with R marking the threshold inside the plot. Its trace, contact dots and cursor use the same physical time as all five robots. Brief contact dwells pause the scene and cursor together. The monospace header Coupled interactions labels the dependency diagram.',
    'Both reduction boxes stay hidden during the flight and its final hold. Next during flight finishes the full sequence. One click after the flight reveals both boxes below the interaction graph; the following click advances to contact insertion. Back first hides the boxes, then permits revisiting earlier contact holds; Next then continues the remaining flight automatically. Back from contact insertion restores the completed flight with both boxes visible. Hidden or blanked playback freezes, and reduced motion uses static holds while retaining the separate box reveal. These archived paths illustrate the structure; they are not timing benchmarks or a certificate of global optimality. No solver is run during playback.',
    ...matchingNotes,
  ],

};
export function sciSlides(theme,math){
  return ['arc','coupling','insertion'].map((kind,i)=>kind==='insertion'?insertionFlowSlide(theme,math):`<section class="slide-template sci-slide" data-sci-kind="${kind}"${kind==='coupling'?' id="coupled-interactions"':''} data-sci-stage="0" aria-label="${{arc:'Boundary arc approximation',coupling:'Coupled interactions and root solving'}[kind]}">
    <canvas class="sci-canvas" width="3200" height="1800" role="img"></canvas>
    <div class="sci-annotations">${kind==='coupling'?matchingMarkup(theme,math):Object.entries(sciLabels).map(([key,label])=>`<span class="sci-label sci-tone-${label.tone??'ink'} ${label.small?'sci-small':''} ${label.size?`sci-size-${label.size}`:''} ${label.mono?'sci-mono':''}" data-sci-label="${key}" style="visibility:hidden">${label.tex?math(label.tex,false):label.text}</span>`).join('')}</div>
    ${kind==='arc'?`<div class="sci-tolerances" role="group" aria-label="Recorded separation tolerance" hidden>${[-3,-5,-6].map((exponent,j)=>`<button type="button" data-sci-tolerance="${j}" aria-pressed="false" aria-label="Separation tolerance 10 to the power ${exponent} meters">${math(arcToleranceTex(exponent),false)}</button>`).join('')}</div>`:''}
    <footer class="slide-footer"><span class="slide-counter"><span class="slide-current">${21+i}</span><span class="slide-counter-separator"> / </span><span class="slide-total">27</span></span></footer>
    <aside class="notes">${notes[kind].map(p=>`<p>${p}</p>`).join('')}</aside>
  </section>`).join('');
}
