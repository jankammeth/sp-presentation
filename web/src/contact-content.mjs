/** Internal source: archived website encounter and the active-set definition in
 * tex/sicon/sections/results/contact_structure.tex and tex/rss/sections/02_setup.tex.
 * No numerical/theorem guarantee is transferred from the SCP view.
 */
function mathLabel(math,tex,x,y,size,color,anchor='middle'){
  const svg=math(tex,false);if(!svg)return '';
  const match=svg.match(/width="([\d.]+)em" height="([\d.]+)em"/);
  const w=Number(match[1])*size,h=Number(match[2])*size;
  return svg.replace(match[0],`x="${anchor==='end'?x-w:anchor==='start'?x:x-w/2}" y="${y-h/2}" width="${w}" height="${h}"`)
    .replace('fill="currentColor"',`fill="${color}"`);
}

export function activeSetCallout(scene,theme,math){
  const C=theme.CONTACT_REPLAY;
  const x=C.frame_left+scene.contacts[0].time/scene.duration*C.frame_width;
  const y=C.frame_top+(C.y_max-scene.separation)/(C.y_max-C.y_min)*C.frame_height;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="contact-active-set" width="${C.width}" height="${C.height}" viewBox="0 0 ${C.width} ${C.height}">
    <path d="M${x},${y+C.active_set_leader_gap}V${y+C.active_set_leader_end}" fill="none" stroke="${C.highlight_color}" stroke-width="${C.highlight_width}"/>
    <text x="${x}" y="${y+C.active_set_label_dy}" text-anchor="middle" dominant-baseline="middle" font-family="${theme.MONO_FONT}" font-size="${C.active_set_label_size}" fill="${C.highlight_color}">Active set</text>
    ${mathLabel(math,String.raw`\mathcal A=\{t\in[0,T]:\|x_1(t)-x_2(t)\|=R\}`,x,y+C.active_set_math_dy,C.active_set_math_size,theme.FOREGROUND)}
  </svg>`;
}

export function distanceAxes(scene,theme,math){
  const C=theme.CONTACT_REPLAY,P=theme.PLOT,size=theme.SLIDE.plot_label_size;
  const x=t=>C.frame_left+t/scene.duration*C.frame_width;
  const y=d=>C.frame_top+(C.y_max-d)/(C.y_max-C.y_min)*C.frame_height;
  const bottom=C.frame_top+C.frame_height,right=C.frame_left+C.frame_width;
  const line=(a,b,c,d)=>`<path d="M${a},${b}L${c},${d}"/>`;
  const label=(tex,a,b,anchor='middle',color=theme.FOREGROUND)=>mathLabel(math,tex,a,b,size,color,anchor);
  let ticks='',labels='';
  for(const [t,tex] of [[0,'0'],[scene.duration,'T']]){
    ticks+=line(x(t),C.frame_top,x(t),C.frame_top+P.tick_length)+line(x(t),bottom,x(t),bottom-P.tick_length);
    labels+=label(tex,x(t),C.x_tick_label_y);
  }
  for(const [d,tex] of [[0,'0'],[scene.separation,'R']]){
    ticks+=line(C.frame_left,y(d),C.frame_left+P.tick_length,y(d))+line(right,y(d),right-P.tick_length,y(d));
    labels+=label(tex,C.frame_left-C.y_tick_label_gap,y(d),'end');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${C.width}" height="${C.height}" viewBox="0 0 ${C.width} ${C.height}" font-family="${theme.FONT}" font-weight="${theme.FONT_WEIGHT}" font-size="${size}" fill="${theme.FOREGROUND}" color="${theme.FOREGROUND}">
    <rect x="${C.frame_left}" y="${C.frame_top}" width="${C.frame_width}" height="${C.frame_height}" fill="${P.background}"/>
    <rect x="${C.frame_left}" y="${y(scene.separation)}" width="${C.frame_width}" height="${y(0)-y(scene.separation)}" fill="${C.exclusion_fill}" fill-opacity="${C.exclusion_opacity}"/>
    <g fill="none" stroke="${C.guide_color}" stroke-width="${C.threshold_width}" stroke-dasharray="${C.threshold_dash.join(' ')}">${line(C.frame_left,y(scene.separation),right,y(scene.separation))}</g>
    <g fill="none" stroke="${P.stroke}" stroke-width="${P.width}"><rect x="${C.frame_left}" y="${C.frame_top}" width="${C.frame_width}" height="${C.frame_height}"/>${ticks}</g>
    ${labels}${label(String.raw`\|x_1(t)-x_2(t)\|`,C.frame_left,C.frame_top-32,'start',C.curve_color)}
    <text x="22" y="${C.frame_top+C.frame_height/2}" text-anchor="middle" transform="rotate(-90 22 ${C.frame_top+C.frame_height/2})">Relative distance (m)</text>
    ${label(String.raw`\text{Time }t\;\text{(s)}`,C.frame_left+C.frame_width/2,C.x_label_y-6)}
  </svg>`;
}
export function contactSlide(scene,theme,math){
  const C=theme.CONTACT_REPLAY;
  return `<section class="slide-template contact-slide" aria-label="Two-robot contact and relative distance" data-contact-stage="trajectories">
    <figure class="contact-scene scene-frame">
      <canvas class="contact-canvas" width="${theme.SLIDE.width*2}" height="${theme.SLIDE.height*2}" role="img" aria-label="Final SCP trajectories, ready to transition to the website solution"></canvas>
      <span class="scene-label scene-title contact-method">Sequential convex programming (SCP)</span>
      <span class="scene-label scene-stage" data-state="converged">✓ Converged</span>
    </figure>
    <figure class="contact-plot" aria-label="Relative distance and minimum-separation threshold R">
      ${distanceAxes(scene,theme,math)}
      <canvas class="contact-distance" width="${C.width*2}" height="${C.height*2}" role="img" aria-label="Relative distance, ready to play"></canvas>
      ${activeSetCallout(scene,theme,math).replace('class="contact-active-set"','class="contact-active-set" aria-hidden="true"')}
    </figure>
    <footer class="slide-footer"><span class="slide-counter" aria-label="Slide number"><span class="slide-current">04</span><span class="slide-counter-separator"> / </span><span class="slide-total">04</span></span></footer>
    <aside class="notes">
      <p>The click advancing from the SCP/scaling slide simultaneously replaces the scaling plot with the distance plot and starts rotating the same scene from overhead back into the website's 3D view. There is no separate setup click on this slide. The discrete samples fade and the drones appear at their start positions. Physical time stays at zero until this entrance is complete, then the replay begins. The two nearly coincident archived curves exchange stroke opacity under the same camera; coefficients are never interpolated. The replay uses the separate continuous solution, so it does not turn the SCP grid guarantee into a continuous-time guarantee.</p>
      <p>The green dashed segment matches the distance curve and joins the actual robot centers. The right-hand trace shows their Euclidean distance, with a threshold at R. Robot poses, rotor phase, camera and plot cursor share one physical time. Each safety envelope has radius R/2.</p>
      <p>Playback automatically freezes at the saved minimum-separation event with touching safety envelopes. The Contact label on a translucent red background, the red point on the distance plot, and the active-set definition appear together on arrival. The active set consists of the times when the center distance equals R; this example has one isolated contact. It holds indefinitely. A click during playback skips to this same contact hold.</p>
      <p>At contact the center distance equals R; the drones themselves do not collide. The region below R is shaded gray. One click from the hold clears the Contact label and active-set annotation and continues the motion and distance trace to the final time, with the red contact point retained. Left returns to the contact hold, then directly to the SCP/scaling slide. Advancing again starts the transition and replay immediately. The website example and the preceding fleet benchmark are separate archives.</p>
    </aside>
  </section>`;
}
