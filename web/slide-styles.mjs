import fs from 'node:fs/promises';
import path from 'node:path';

export const stylesheets=[
  'node_modules/reveal.js/dist/reset.css',
  'node_modules/reveal.js/dist/reveal.css',
  'src/template.css',
  'src/title.css',
  'src/closing.css',
  'src/roadmap.css',
  'src/fleet.css',
  'src/cornell.css',
  'src/pipeline.css',
  'src/trajectories.css',
  'src/tracking.css',
  'src/objective.css',
  'src/scp.css',
  'src/results.css',
  'src/contact.css',
  'src/contact-cases.css',
  'src/result-callout.css',
  'src/relative.css',
  'src/barycentric.css',
  'src/normalization.css',
  'src/theory.css',
  'src/sci.css',
  'src/finale.css'
];

// The authoring project installs dependencies under web/, the source export at its root.
export async function slideStyles(theme,root,packageRoot=root){
  const tokens={};
  for(const [key,value] of Object.entries(theme))if(typeof value==='string')tokens[key.toLowerCase().replaceAll('_','-')]=value.startsWith('#')?value:JSON.stringify(value);
  for(const [key,value] of Object.entries(theme.SLIDE))tokens[`slide-${key.replaceAll('_','-')}`]=`${value}px`;
  for(const [key,value] of Object.entries(theme.FLEET_INTRO))if(typeof value==='number'){
    const unit=key.endsWith('_seconds')?'s':key.endsWith('_opacity')||key.endsWith('_tint')?'':'px';
    tokens[`fleet-${key.replaceAll('_','-')}`]=`${value}${unit}`;
  }
  for(const [key,value] of Object.entries(theme.ROADMAP))if(typeof value!=='object')tokens[`roadmap-${key.replaceAll('_','-')}`]=typeof value==='number'&&key!=='line_height'?`${value}px`:value;
  for(const [key,value] of Object.entries(theme.TITLE_SLIDE))if(typeof value!=='object'){
    tokens[`title-${key.replaceAll('_','-')}`]=typeof value==='number'&&!key.endsWith('_line_height')?`${value}px`:value;
  }
  for(const [key,value] of Object.entries(theme.CLOSING_SLIDE)){
    tokens[`closing-${key.replaceAll('_','-')}`]=typeof value==='number'&&!key.endsWith('_line_height')?`${value}px`:value;
  }
  for(const key of ['plot_left','plot_top','width','height'])tokens[`results-${key.replaceAll('_','-')}`]=`${theme.FLEET_SCALING[key]}px`;
  for(const key of ['plot_left','plot_top','width','height'])tokens[`contact-${key.replaceAll('_','-')}`]=`${theme.CONTACT_REPLAY[key]}px`;
  for(const key of ['label_size','math_size','caption_size','callout_width'])tokens[`relative-${key.replaceAll('_','-')}`]=`${theme.RELATIVE_VIEW[key]}px`;
  for(const key of ['curve_color','ball_color','plane_color','contact_color'])tokens[`relative-${key.replaceAll('_','-')}`]=theme.RELATIVE_VIEW[key];
  for(const key of ['math_size','cost_size','caption_size','small_size','callout_size'])tokens[`barycentric-${key.replaceAll('_','-')}`]=`${theme.BARYCENTRIC[key]}px`;
  for(const key of ['common_color','relative_color','trajectory_color'])tokens[`barycentric-${key.replaceAll('_','-')}`]=theme.BARYCENTRIC[key];
  for(const key of ['panel_left','panel_top','panel_width','panel_height','heading_size','heading_line_height','heading_offset_y','list_top','list_row','list_size','list_number_width','list_label_width','list_math_gap','takeaway_size','tuple_gap','tuple_size','bounds_gap','bounds_size','bounds_line_height'])tokens[`normalization-${key.replaceAll('_','-')}`]=`${theme.NORMALIZATION[key]}${key.endsWith('line_height')?'':'px'}`;
  for(const key of ['reflection_ghost_color','reflection_selected_color'])tokens[`normalization-${key.replaceAll('_','-')}`]=theme.NORMALIZATION[key];
  for(const [key,value] of Object.entries(theme.CONTACT_THEORY))if(typeof value!=='object')tokens[`theory-${key.replaceAll('_','-')}`]=typeof value==='number'?`${value}px`:value;
  for(const [key,value] of Object.entries(theme.CONTACT_CATALOGUE))if(typeof value!=='object')tokens[`catalogue-${key.replaceAll('_','-')}`]=typeof value==='number'?`${value}px`:value;
  for(const [key,value] of Object.entries(theme.CONTACT_CASES))if(typeof value!=='object')tokens[`contact-cases-${key.replaceAll('_','-')}`]=typeof value==='number'?`${value}px`:value;
  for(const [key,value] of Object.entries(theme.CONTACT_CONSTRUCTION))if(typeof value!=='object')tokens[`construction-${key.replaceAll('_','-')}`]=typeof value==='number'?`${value}px`:value;
  for(const [key,value] of Object.entries(theme.SCI_CHAPTER))if(typeof value!=='object')tokens[`sci-${key.replaceAll('_','-')}`]=typeof value==='number'?`${value}px`:value;
  for(const [key,value] of Object.entries(theme.RESULT_CALLOUT))tokens[`result-callout-${key.replaceAll('_','-')}`]=typeof value==='number'&&key!=='line_height'?`${value}px`:value;
  for(const key of ['callout_ring_seconds','callout_leader_seconds','callout_label_seconds'])tokens[`results-${key.replace('_seconds','').replaceAll('_','-')}`]=`${theme.FLEET_SCALING[key]}s`;
  tokens['results-k-reveal']=`${theme.DISCRETIZATION_SCALING.reveal_seconds}s`;
  for(const [key,value] of Object.entries(theme.SCP))if(!key.endsWith('seconds'))tokens[`scp-${key.replaceAll('_','-')}`]=`${value}px`;
  {const {stroke,opacity}=theme.SCENE_FRAME,rgb=[1,3,5].map(i=>parseInt(stroke.slice(i,i+2),16));
    tokens['scene-frame-color']=`rgba(${rgb.join(',')},${opacity})`;}
  for(const [key,value] of Object.entries(theme.SCENE_FRAME))tokens[`scene-frame-${key.replaceAll('_','-')}`]=typeof value==='number'&&key!=='opacity'?`${value}px`:value;
  theme.ROBOT_COLORS.forEach((value,index)=>tokens[`robot-${index}`]=value);
  tokens['pipeline-panel-tint']=theme.PIPELINE.panel_tint;
  tokens['pipeline-panel-edge-tint']=theme.PIPELINE.panel_edge_tint;
  tokens['pipeline-online-start']=theme.PIPELINE.online_start;
  tokens['pipeline-tracking-left']=theme.PIPELINE.tracking_left;
  for(const [key,value] of Object.entries(theme.TRACKING.legend))tokens[`tracking-legend-${key.replaceAll('_','-')}`]=`${value}px`;
  tokens['tracking-planning-color']=theme.TRACKING.planning_color;
  tokens['tracking-execution-color']=theme.TRACKING.execution_color;
  tokens['tracking-execution-width']=`${theme.TRACKING.execution_width}px`;
  tokens['tracking-execution-opacity']=theme.TRACKING.execution_opacity;
  tokens['tracking-rmse-color']=theme.TRACKING.rmse_color;
  tokens['tracking-rmse-width']=theme.TRACKING.rmse_width;
  theme.TRACKING.series_dashes.forEach((dash,i)=>tokens[`tracking-series-${i+1}-dash`]=dash.join(' ')||'none');
  tokens['tracking-rmse-label-delay']=`${theme.TRACKING.rmse_label_delay_seconds}s`;
  tokens['problem-shift-duration']=`${theme.PROBLEM_INTRO.shift_seconds}s`;
  for(const [key,value] of Object.entries(theme.CALLOUT))tokens[`callout-${key.replaceAll('_','-')}`]=value;
  for(const [key,value] of Object.entries(theme.CORNELL_SETUP))if(typeof value==='number')tokens[`cornell-${key.replaceAll('_','-')}`]=`${value}px`;
  const cornellKeyframeTokens=Object.entries(theme.CORNELL_SETUP.keyframes).filter(([,value])=>typeof value==='number').map(([key,value])=>`--fleet-${key.replaceAll('_','-')}:${value}px`).join(';');
  const tokenCss=':root{'+Object.entries(tokens).map(([key,value])=>`--${key}:${value}`).join(';')+'}'+`.cornell-setup{${cornellKeyframeTokens}}`;
  async function inlineCss(relative){
    const file=path.join(relative.startsWith('node_modules/')?packageRoot:root,relative);let css=await fs.readFile(file,'utf8');
    const urls=[...new Set([...css.matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g)].map(match=>match[1]))];
    for(const url of urls){
      if(url.startsWith('data:')||url.startsWith('http'))continue;
      const bytes=await fs.readFile(path.resolve(path.dirname(file),url));
      const type=url.endsWith('.woff2')?'font/woff2':url.endsWith('.woff')?'font/woff':url.endsWith('.otf')?'font/otf':'font/ttf';
      css=css.replaceAll(url,`data:${type};base64,${bytes.toString('base64')}`);
    }
    return css;
  }
  return (await Promise.all(stylesheets.map(inlineCss))).join('\n')+'\n'+tokenCss;
}
