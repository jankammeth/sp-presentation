// Checked against SICON sections/results/contact_structure.tex, results/problem_setup.tex
// and proofs/contact_laws.tex (2026-11-04): D_t^4 r = r mu in distributions.
// Near an isolated contact, mu = mu({t_c}) delta_{t_c}; r delta_{t_c} = r(t_c) delta_{t_c}.
// Continuity uses double jump brackets; the ordinary arc density is Lambda(t).
// Internal provenance stays here and in build metadata, not in the speaker notes.
export const constructionDescriptions=[
  'Three fixed sketches and their governing equations: a free cubic with zero fourth derivative, an isolated contact whose distributional fourth derivative is an outward radial Dirac atom, and a boundary arc with nonnegative distributed radial reaction.',
  'The three sketches remain fixed. Shared junction conditions reveal beneath them: position, velocity and acceleration are continuous, the relative distance is one, and velocity is tangent at contact.',
];
export const constructionLabels={
  constructionFreeCaption:{text:'Free segment',mono:true,constructionSize:'caption_size'},
  constructionPointCaption:{text:'Isolated contact',mono:true,constructionSize:'caption_size'},
  constructionArcCaption:{text:'Boundary arc',mono:true,constructionSize:'caption_size'},
  constructionFreeLaw:{tex:String.raw`r^{(4)}=0`,constructionSize:'law_size'},
  constructionPointLaw:{tex:String.raw`D_t^4r=\mu(\{t_c\})\,r(t_c)\,\delta_{t_c}`,constructionSize:'law_size'},
  constructionArcLaw:{tex:String.raw`r^{(4)}=\Lambda(t)\,r`,constructionSize:'law_size'},
  constructionContactTime:{tex:'t_c',constructionSize:'contact_label_size'},
  constructionContinuityCaption:{text:'Continuity at contact',mono:true,tone:'muted',constructionSize:'junction_caption_size'},
  constructionTangencyCaption:{text:'Contact and tangency',mono:true,tone:'muted',constructionSize:'junction_caption_size'},
  constructionContinuity:{tex:String.raw`\llbracket r\rrbracket_{t_c}=\llbracket\dot r\rrbracket_{t_c}=\llbracket\ddot r\rrbracket_{t_c}=0`,constructionSize:'junction_size'},
  constructionTangency:{tex:String.raw`\|r(t_c)\|=1,\qquad r(t_c)^\top\dot r(t_c)=0`,constructionSize:'junction_size'},
};
export const constructionNotes={
  construction:[
    'In normalized relative coordinates, the three pieces obey the fourth-order stationarity law. On a free segment the reaction vanishes, so the fourth derivative is zero and the motion is cubic. Near an isolated interior contact tc, the reaction measure is mu({tc}) times the unit Dirac measure at tc. The displayed D_t^4 denotes the distributional fourth derivative: its atom is mu({tc}) r(tc) delta_tc. This local equation is equivalent to a jump in jerk equal to mu({tc}) r(tc); it is not a finite ordinary fourth derivative at tc. The mass is nonnegative, and a zero-mass touch is allowed. Along an open boundary arc, the ordinary fourth derivative equals Lambda(t) r(t), with nonnegative density Lambda(t) and unit relative distance. The arrows indicate reaction direction, not magnitude.',
    '🔵 At an interior junction, position, velocity and acceleration have zero jumps, so they are continuous. Double brackets denote the right limit minus the left limit. The contact state lies on the unit circle and its velocity is tangent. The same continuity and radial-jump laws apply at boundary-arc endpoints, where atoms may occur. For a chosen contact pattern, the piece dynamics, these junction conditions and the prescribed endpoint states form the candidate-construction equations. This is the matching-system idea we will use later. Clearance and reaction signs still require checking, and matching alone does not establish global optimality. We now ask which contact patterns can contain the selected global minimizer.',
    'Speaker reference: the sketches use separate archived F, P and A teaching representatives, with fixed rigid display rotations. The free example is geometrically straight but cubic in physical time. Cubics use exact Bezier controls and the boundary arc is the exact unit-circle image of the archived angular trajectory. The white inset clips the disk while the visible path excerpts end inside the frame. Their endpoint markers delimit the shown excerpts, not the original boundary-value problem. The diagrams never move during the junction reveal. These local laws describe feasible stationary trajectories with a finite nonnegative reaction measure supported on contact. They are not a new solve or an additional numerical guarantee.',
  ],
};
