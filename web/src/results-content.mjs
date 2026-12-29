import {sceneLabels} from './objective-content.mjs';

export function discretizationCutoff(data,fraction){
  const points=data.series.find(series=>series.method==='scp').points;
  if(points.some(point=>!Number.isFinite(point.max_relative_deficit)))throw new Error('Missing archived K-sweep clearance statistics');
  const first=points.find((point,index)=>points.slice(index).every(p=>p.max_relative_deficit<fraction));
  if(!first)throw new Error('No tested K meets the proposed maximum-deficit threshold');
  return first.K;
}

/** Benchmark statistics are explicitly imported from saved observations.
 * The two-robot drawing is a separate teaching example, never a timed benchmark run.
 */
function timingPlot(data, theme, math, axis, staged=false) {
  const isFleet=axis==='N';
  // Frame and axis labels stay visible. Repeated indices reveal each visual
  // layer together, even though the cutoff wash must sit behind the data.
  const reveal=(content,index)=>!isFleet&&staged
    ?`<g class="fragment k-reveal" data-fragment-index="${index}">${content}</g>`:content;
  const s={...theme.FLEET_SCALING,...(isFleet?{}:theme.DISCRETIZATION_SCALING)},p=theme.PLOT,size=theme.SLIDE.plot_label_size;
  const series=data.series.find(series=>series.method==='scp');
  const x=n=>s.frame_left+(n-s.x_min)/(s.x_max-s.x_min)*s.frame_width;
  const y=t=>s.frame_top+(Math.log10(s.y_max)-Math.log10(t))/
    (Math.log10(s.y_max)-Math.log10(s.y_min))*s.frame_height;
  const right=s.frame_left+s.frame_width,bottom=s.frame_top+s.frame_height;
  const path=points=>points.map(([a,b],i)=>`${i?'L':'M'}${a},${b}`).join(' ');
  const text=(value,a,b,anchor='middle',extra='')=>`<text x="${a}" y="${b}" text-anchor="${anchor}" ${extra}>${value}</text>`;
  const label=(tex,a,b,anchor='middle')=>{
    let svg=math(tex,false);
    if(!svg)return ''; // First build pass only collects LaTeX expressions.
    const match=svg.match(/width="([\d.]+)em" height="([\d.]+)em"/);
    const width=Number(match[1])*size,height=Number(match[2])*size;
    const left=anchor==='end'?a-width:anchor==='start'?a:a-width/2;
    svg=svg.replace(match[0],`x="${left}" y="${b-height/2}" width="${width}" height="${height}"`);
    return svg;
  };
  const line=(a,b,c,d,extra='')=>`<path d="M${a},${b}L${c},${d}" ${extra}/>`;
  let ticks='',labels='';
  for(const n of s.x_ticks){
    ticks+=line(x(n),s.frame_top,x(n),s.frame_top+p.tick_length)+line(x(n),bottom,x(n),bottom-p.tick_length);
    labels+=label(String(n),x(n),s.x_tick_label_y);
  }
  for(let exponent=Math.floor(Math.log10(s.y_min));exponent<=Math.ceil(Math.log10(s.y_max));exponent++){
    const value=10**exponent;
    if(value>=s.y_min&&value<=s.y_max){
      ticks+=line(s.frame_left,y(value),s.frame_left+p.tick_length,y(value))+line(right,y(value),right-p.tick_length,y(value));
      labels+=label(`10^{${exponent}}`,s.frame_left-s.y_tick_label_gap,y(value),'end');
    }
    for(let k=2;k<10;k++){
      if(value*k<s.y_min||value*k>s.y_max)continue;
      const at=y(value*k);
      ticks+=line(s.frame_left,at,s.frame_left+p.tick_length/2,at)+line(right,at,right-p.tick_length/2,at);
    }
  }
  const color=s.scp_color;
  const marker=(a,b)=>`<circle cx="${a}" cy="${b}" r="${s.marker_radius}" fill="${s.marker_fill}" stroke="${color}" stroke-width="${s.marker_width}"/>`;
  let bands='';
  for(const [low,high,opacity] of [['q025','q975',s.outer_opacity],['q25','q75',s.scp_inner_opacity]]){
    const points=[...series.points.map(a=>[x(a[axis]),y(a[high])]),...series.points.toReversed().map(a=>[x(a[axis]),y(a[low])])];
    bands+=`<path d="${path(points)}Z" fill="${color}" opacity="${opacity}"/>`;
  }
  const curves=`<path d="${path(series.points.map(a=>[x(a[axis]),y(a.median)]))}" fill="none" stroke="${color}" stroke-width="${s.line_width}"/>`
    +series.points.map(point=>marker(x(point[axis]),y(point.median))).join('');
  // Inset keys share the slide-1 swatch geometry and occupy empty plot space.
  const key=theme.TRACKING.legend,a=s.frame_left+s.legend_inset_x,row=s.frame_top+s.legend_inset_y;
  // The fixed parameter comes from each experiment's own snapshot protocol.
  const fixed=isFleet?`K=${data.protocol.scp_intervals}`:`N=${data.protocol.fleet_size}`;
  const legend=line(a,row,a+key.swatch_width,row,`stroke="${color}" stroke-width="${s.line_width}"`)
    +marker(a+key.swatch_width/2,row)
    +label(String.raw`\text{SCP }(${fixed})`,a+key.swatch_width+key.key_gap,row,'start');
  // The largest fleet's median; complete in the standalone SVG, animated in the deck.
  // Keep its label above the frame, independent of the inset legend.
  const last=series.points.at(-1),px=x(last[axis]),py=y(last.median),r=s.callout_ring_radius;
  const baseline=s.frame_top-s.callout_top_gap+s.callout_baseline_shift*theme.SLIDE.callout_label_size;
  const callout=isFleet?`<g class="fleet-callout" fill="none" stroke="${s.callout_color}" stroke-width="${s.callout_width}">
      <circle class="fleet-callout-ring" cx="${px}" cy="${py}" r="${r}" pathLength="1" transform="rotate(-90 ${px} ${py})"/>
      <path class="fleet-callout-leader" d="M${px},${py-r}V${baseline+s.callout_leader_gap}" pathLength="1"/>
      <text class="fleet-callout-label" x="${right}" y="${baseline}" text-anchor="end" stroke="none" fill="${s.callout_color}" font-family="${theme.MONO_FONT},monospace" font-weight="400">${last.median.toFixed(1)} s (N=${last.N})</text>
    </g>`:'';
  // The upper panel supplies the shared band key, leaving the cutoff unobstructed.
  const bandNote=isFleet?text('Median / IQR / 95%',right-s.band_note_inset_x,
    bottom-s.band_note_bottom,'end'):'';
  let cutoffShade='',cutoffAnnotation='';
  if(!isFleet){
    const cut=x(discretizationCutoff(data,s.cutoff_fraction));
    cutoffShade=`<rect x="${s.frame_left}" y="${s.frame_top}" width="${cut-s.frame_left}" height="${s.frame_height}" fill="${s.cutoff_color}" opacity="${s.cutoff_tint}"/>`;
    cutoffAnnotation=`<g class="k-cutoff" fill="${s.cutoff_color}">
      ${line(cut,s.frame_top,cut,bottom,`stroke="${s.cutoff_color}" stroke-width="${s.cutoff_width}" stroke-dasharray="${s.cutoff_dash.join(' ')}"`)}
      ${text('Max. deficit',cut+s.cutoff_label_dx,s.frame_top+s.cutoff_label_top,'start')}
      ${text(`&lt;${s.cutoff_fraction*100}% of R`,cut+s.cutoff_label_dx,s.frame_top+s.cutoff_label_top+s.cutoff_label_line_gap,'start')}
    </g>`;
  }
  const description=isFleet?'Fleet-size experiment: 2 to 20 robots, K=200, 50 seeds per size.':'Archived discretization experiment: K=10 to 200 intervals, N=16, 48 preselected seeds per K.';
  const xLabel=isFleet?String.raw`\text{Number of robots }N`:String.raw`\text{Number of intervals }K`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="${isFleet?'fleet':'discretization'}-plot" width="${s.width}" height="${s.panel_height}" viewBox="0 0 ${s.width} ${s.panel_height}" overflow="visible" role="img" aria-label="${description} SCP computation time in seconds, logarithmic time axis. Median, IQR and central 95 percent range over saved solver-converged runs."
    font-family="${theme.FONT},sans-serif" font-size="${size}" font-weight="${theme.FONT_WEIGHT}" fill="${theme.FOREGROUND}" color="${theme.FOREGROUND}">
    <rect x="${s.frame_left}" y="${s.frame_top}" width="${s.frame_width}" height="${s.frame_height}" fill="${p.background}"/>
    ${reveal(cutoffShade,2)}${reveal(bands+curves,1)}
    <g fill="none" stroke="${p.stroke}" stroke-width="${p.width}"><rect x="${s.frame_left}" y="${s.frame_top}" width="${s.frame_width}" height="${s.frame_height}"/>${ticks}</g>
    ${callout}${labels}${reveal(legend,1)}<g fill="${theme.MUTED}">${bandNote}</g>${reveal(cutoffAnnotation,2)}
    ${text('Computation time (s)',22,s.frame_top+s.frame_height/2,'middle',`transform="rotate(-90 22 ${s.frame_top+s.frame_height/2})"`)}
    ${label(xLabel,s.frame_left+s.frame_width/2,s.x_label_y-6)}
  </svg>`;
}

export const fleetPlot=(data,theme,math)=>timingPlot(data,theme,math,'N');
export const discretizationPlot=(data,theme,math,staged=false)=>timingPlot(data,theme,math,'K',staged);

export function scalingPlots(data,kData,theme,math,staged=false){
  const s=theme.FLEET_SCALING;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="scaling-plots" width="${s.width}" height="${s.height}" viewBox="0 0 ${s.width} ${s.height}">
    ${fleetPlot(data,theme,math)}
    <g transform="translate(0 ${s.k_plot_top})">${discretizationPlot(kData,theme,math,staged)}</g>
  </svg>`;
}

export function resultsSlide(data,kData,theme,math){
  const series=data.series.find(series=>series.method==='scp');
  return `<section class="slide-template results-slide" aria-label="Solved trajectories and computation time versus N and K">
    <figure class="results-scene scene-frame" data-scene="scp">
      <canvas class="results-trajectories" width="${theme.SLIDE.width*2}" height="${theme.SLIDE.height*2}" role="img" aria-label="Final archived two-robot SCP trajectories, with discrete time samples, unchanged from the preceding slide"></canvas>
      ${sceneLabels({symbol:'✓',text:'Converged',state:'converged'})}
    </figure>
    <span class="fragment fleet-callout-cue" data-fragment-index="0" aria-hidden="true"></span>
    <figure class="results-plot">${scalingPlots(data,kData,theme,math,true)}</figure>
    <footer class="slide-footer"><span class="slide-counter" aria-label="Slide number"><span class="slide-current">03</span><span class="slide-counter-separator"> / </span><span class="slide-total">03</span></span></footer>
    <aside class="notes">
      <p>The left side holds the preceding teaching example's final archived SCP iterate, with exactly the same cubic paths, discrete samples, overhead camera and scale. It is separate from the benchmark on the right and has no claimed computation time. The teaching solve uses clamped cubic splines and exact integrated squared acceleration. Its enforced constraints certify the grid points only.</p>
      <p>The upper right plot shows SCP in the fleet-size experiment: 50 seeds per size, N=2,4,...,20, with planar configurations sampled independently in a disk of radius 5 sqrt(N/2), resting endpoints, R=0.5 m and T=10 sqrt(N/2) s. Measurements use an Apple M3 Pro with 36 GB memory. SCP uses 200 intervals with piecewise-constant acceleration and a 300 s time limit.</p>
      <p>The lower plot shows the original archived K sweep at N=${kData.protocol.fleet_size}: K=${kData.protocol.intervals.join(',')}, with ${kData.protocol.archived_seeds_per_K} saved seeds at every K. Its archive selected eligible seeds using a homotopy filter before the sweep. These are conditional statistics for that saved cohort, not an unfiltered 50-seed study, the newer accuracy sweep, or the same sample as the upper plot. The lower plot uses the original scp_time field. No new solve or timing measurement was performed.</p>
      <p>The time axis is logarithmic in seconds. The blue line and filled circles show medians. Darker shading shows the interquartile range (25th to 75th percentiles), and lighter shading the central 95% range (2.5th to 97.5th percentiles) across SCP's solver-converged runs. These are empirical ranges, not confidence intervals. Failures and timeouts are excluded from timing summaries. SCP enforces separation at grid points; this timing plot makes no continuous-time separation or global-optimality guarantee.</p>
      <p>The upper plot uses archived benchmark_runtime, equal to reported_runtime. Both plots use the same logarithmic seconds range and linear horizontal axes. The legends identify the fixed parameter: K=${data.protocol.scp_intervals} above, N=${kData.protocol.fleet_size} below. Initially the N plot and the empty K frame, ticks and axis labels are visible.</p>
      <p>Click once: a red ring, leader and label mark the largest fleet, ${series.points.at(-1).median.toFixed(1)} s median at N=20 over ${series.points.at(-1).converged} of ${series.points.at(-1).attempted} solver-converged runs. Left hides it again.</p>
      <p>The next click adds the K median curve, markers, bands and SCP legend inside the existing frame. A further click adds the faint red shading, dashed cutoff and Max. deficit label at K=${discretizationCutoff(kData,theme.DISCRETIZATION_SCALING.cutoff_fraction)}. The first tested K whose maximum relative deficit across all 48 saved seeds is below ${theme.DISCRETIZATION_SCALING.cutoff_fraction*100}% of R, and remains below at later tested K, defines the line. The empirical maximum deficits are 9.49% at K=150 and 5.22% at K=200. This chosen tolerance is not a collision-free or no-missed-encounter guarantee. Left hides the cutoff, then the K data and legend, then the N callout, preserving the K frame and axes. The next forward click after the cutoff enters the contact replay.</p>
    </aside>
  </section>`;
}
