import {pipelineSlide} from './src/pipeline-content.mjs';
import {objectiveSlide} from './src/objective-content.mjs';
import {scpNotes} from './src/scp-content.mjs';
import {resultsSlide} from './src/results-content.mjs';
import {contactSlide} from './src/contact-content.mjs';
import {contactCasesSlide} from './src/contact-cases-content.mjs';
import {fleetSlide} from './src/fleet-content.mjs';
import {roadmapSlide} from './src/roadmap-content.mjs';
import {titleSlide} from './src/title-content.mjs';
import {closingSlide} from './src/closing-content.mjs';
import {relativeSlide} from './src/relative-content.mjs';
import {barycentricSlide} from './src/barycentric-content.mjs';
import {normalizationSlide} from './src/normalization-content.mjs';
import {theorySlides} from './src/theory-content.mjs';
import {sciSlides} from './src/sci-content.mjs';
import {prioritySlide} from './src/priority-content.mjs';
import {obstacleSlide} from './src/obstacle-content.mjs';
import {boundsSlide} from './src/bounds-content.mjs';
import {finaleSlides} from './src/finale-content.mjs';

// One slide order for the full authoring build and the standalone source distribution.
export function semesterHTML(inputs,{theme,renderMath,css,js}){
  const {
    titleImages,robotCount,wallSeconds,papers,roadmapImages,trackingFigures,trackingMetrics,
    trackingLayout,collisionScene,fleetData,kData,encounterArchive,contactCases,phaseImages,
    largeFleetMedia,closingPortraits,people,
  }=inputs;
  const slides=[
    titleSlide(titleImages,theme,robotCount,wallSeconds,papers),
    roadmapSlide(theme,roadmapImages),
    fleetSlide(renderMath),
    pipelineSlide(trackingFigures,trackingMetrics,trackingLayout,renderMath,theme.PIPELINE),
    objectiveSlide(renderMath,collisionScene,scpNotes),
    resultsSlide(fleetData,kData,theme,renderMath),
    contactSlide(encounterArchive,theme,renderMath),
    contactCasesSlide(theme,renderMath,contactCases),
    barycentricSlide(theme,renderMath),
    relativeSlide(encounterArchive,theme,renderMath),
    normalizationSlide(theme,renderMath),
    theorySlides(theme,renderMath,phaseImages),
    sciSlides(theme,renderMath),
    finaleSlides(['evidence']),
    boundsSlide(theme,renderMath),
    obstacleSlide({denseCover:true,media:inputs.campusMedia},theme,renderMath),
    prioritySlide(),
    finaleSlides(['spatial'],largeFleetMedia),
    closingSlide(titleImages,theme,robotCount,wallSeconds,papers,closingPortraits,people),
  ].join('');
  return `<!doctype html>
<html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Semester presentation · Opening</title><style>${css}</style></head>
<body data-ready="false" data-linear="true"><div class="reveal"><div class="slides">${slides}</div></div><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`;
}
