// The approved cover with an automatically looping, exact archived SCI flight.
export function coverScene(theme, count, seconds) {
  return `<figure class="title-scene-frame" aria-label="${count.toLocaleString('en-US')} robots, repeating grid-to-double-helix flight">
      <canvas class="title-scene" width="${theme.SLIDE.width}" height="${theme.SLIDE.height}" aria-label="Saved SCI motion playing forward and backward on repeat"></canvas>
      <span class="scene-label scene-status" aria-hidden="true">✓ Collision-free</span>
      <span class="scene-label scene-count" aria-hidden="true">${count.toLocaleString('en-US')} robots</span>
      <span class="scene-label scene-time" aria-hidden="true">Computed in ${seconds.toFixed(2)} s</span>
    </figure>`;
}

export function coverLogos(images) {
  return `<img class="title-eth" src="${images['eth.svg']}" alt="ETH Zürich">
    <img class="title-idsc" src="${images['idsc.svg']}" alt="IDSC">`;
}

export function coverResources(images, papers) {
  const repo='https://github.com/jankammeth/sci';
  return `<div class="title-resources" role="group" aria-label="Code and papers">
      <a class="title-resource" href="${repo}" target="_blank" rel="noopener" aria-label="Sequential Contact Insertion GitHub repository">
        <span class="title-qr-frame"><img class="title-qr" src="${images['sci-qr.svg']}" alt="QR code for the SCI GitHub repository"></span>
        <span class="title-resource-label">SCI code<small>GitHub</small></span>
      </a>
      ${papers.map(paper=>`<a class="title-resource" data-arxiv-paper="${paper.id}" href="${paper.url}" target="_blank" rel="noopener" aria-label="${paper.title} — arXiv preprint">
        <span class="title-qr-frame"><img class="title-qr" src="${images[paper.qr]}" alt="QR code for the ${paper.label.toLowerCase()} arXiv preprint"></span>
        <span class="title-resource-label">${paper.label}<small>arXiv</small></span>
      </a>`).join('')}
    </div>`;
}

export function titleSlide(images, theme, count, seconds, papers) {
  return `<section class="slide-template title-slide" aria-label="Contact-based optimization for collision-free motion planning — title slide">
    ${coverScene(theme,count,seconds)}
    ${coverLogos(images)}
    <div class="title-semester">Semester Project</div>
    <h1 class="title-heading">Contact-based optimization for<br>collision-free motion planning</h1>
    <div class="title-authors"><p>Jan Kamm</p><p>Antonio Terpin</p><p>Prof. Dr. Raffaello D’Andrea</p></div>
    ${coverResources(images,papers)}
    <aside class="notes">Jan Kamm. Semester Project, IDSC, ETH Zurich. Supervised by Antonio Terpin and Prof. Dr. Raffaello D’Andrea. The archived ${count.toLocaleString('en-US')}-robot SCI flight plays automatically, forward and backward along the same saved cubics, from grid to double helix. The archived run took ${seconds.toFixed(2)} s of wall time, validated independently with the floating-point allowance kept in the asset provenance. The reverse is presentation playback, not a second solve. Playback pauses when this slide or browser tab is hidden. The QR codes open the SCI GitHub repository and the two arXiv preprints. Click elsewhere to begin the research roadmap.</aside>
  </section>`;
}
