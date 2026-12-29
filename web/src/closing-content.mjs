import {coverLogos,coverResources,coverScene} from './title-content.mjs';

export function closingSlide(images, theme, count, seconds, papers, portraits, people) {
  return `<section class="slide-template title-slide closing-slide" id="thank-you" aria-label="Thank you — team, code and papers">
    ${coverScene(theme,count,seconds)}
    ${coverLogos(images)}
    ${coverResources(images,papers)}
    <div class="closing-team">
      <h1 class="title-heading closing-heading">Thank you</h1>
      <div class="closing-people" role="group" aria-label="Project team">
      ${people.map(person=>{
        // Preserve the IROS slide's original crop using CSS, not a modified photo.
        const {l,r,t,b}=person.crop,w=1-l-r,h=1-t-b;
        return `<figure class="closing-person">
          <div class="closing-portrait"><img src="${portraits[person.file]}" alt="${person.name}" style="width:${100/w}%;height:${100/h}%;left:${-100*l/w}%;top:${-100*t/h}%"></div>
          <figcaption>${person.name}</figcaption>
        </figure>`;
      }).join('')}
      </div>
    </div>
    <aside class="notes">Thank you. Jan Kamm, Antonio Terpin and Prof. Dr. Raffaello D’Andrea. The three QR codes open the SCI code and the two arXiv papers. Leave this slide visible for questions. The same archived SCI flight as the opening plays forward and backward; playback pauses off slide or when the browser tab is hidden.</aside>
  </section>`;
}
