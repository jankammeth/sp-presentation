import {drawContactCases} from './contact-cases-renderer';
import {contactCases} from './contact-cases-model';
/** Speaker holds follow the script: isolated contact, boundary arc, proposition. */
export function contactCasesAnimation(slide:HTMLElement){
  const canvas=slide.querySelector<HTMLCanvasElement>('canvas')!,ctx=canvas.getContext('2d')!;
  const stages=['isolated','boundary','proposition'];let stage=0;
  function paint(){
    ctx.setTransform(2,0,0,2,0,0);drawContactCases(ctx,stage>0);
    slide.dataset.contactCasesStage=stages[stage];
    slide.dataset.playback='held';
    canvas.dataset.physicalTimes=JSON.stringify(contactCases.map(row=>row.time));
    canvas.setAttribute('aria-label','Top: two robots held at tc, with their distance touching R at the same time.'+(stage>0?' Bottom: two robots held at the midpoint of a boundary arc, with their distance equal to R throughout the marked interval [ta,tb].':''));
  }
  function select(next:number){stage=next;paint();}
  return {slide,start(){select(0);},reset(){select(0);},hold(){select(2);},
    forward(){if(stage===2)return 'advance';select(stage+1);return 'hold';},
    back(){if(stage===0)return 'previous';select(stage-1);return 'hold';},pause(){}};
}
