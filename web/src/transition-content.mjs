/** Stable column identities shared by playback, drawing and annotation labels. */
export const transitionCases={
  grazing:{mode:'Grazing',transition:'F → P',heading:'First contact',sheet:'F',failure:'grazing_failure',resolved:'grazing_resolution'},
  split:{mode:'Osculation',transition:'P → PP',heading:'Contact splitting',sheet:'P',failure:'split_failure',resolved:'split_resolution'},
  arc:{mode:'Osculation',transition:'P → A',heading:'Arc formation',sheet:'P',failure:'arc_failure',resolved:'arc_resolution'},
  merger_pa:{mode:'Merger',transition:'PA → A',sheet:'PA',resolved:'merger_pa'},
  merger_ap:{mode:'Merger',transition:'AP → A',sheet:'AP',resolved:'merger_ap'},
};
export const transitionColumns={transitions:['grazing','split','arc'],mergers:['merger_pa','merger_ap']};
export const transitionLabels=Object.fromEntries(Object.entries(transitionCases).flatMap(([id,c])=>[
  [`${id}Mode`,{text:c.mode,mono:true,tone:'muted',transitionSize:'panel_label_size'}],
  [`${id}Transition`,{text:c.transition,mono:true,tone:'muted',transitionSize:'panel_label_size'}],
  [`${id}Distance`,{tex:String.raw`\|r(t)\|`,transitionSize:'norm_size'}],
  [`${id}Radius`,{tex:'R',transitionSize:'axis_size'}],
  [`${id}Time`,{tex:'t',transitionSize:'axis_size'}],
]));
export const transitionLabelColor=(label,theme)=>label.sheet?
  theme.PHASE_FIGURES.surface_colors[theme.PHASE_FIGURES.surface_labels.indexOf(label.sheet)]:undefined;
export const transitionLabelsFor=kind=>Object.fromEntries(transitionColumns[kind].flatMap(id=>
  Object.entries(transitionLabels).filter(([key])=>key.startsWith(id))));
