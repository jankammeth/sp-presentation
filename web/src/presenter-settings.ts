import theme from '../generated/theme.json';
const P=theme.PRESENTER;
export function presenterSettings(value:unknown){
  const saved=value&&typeof value==='object'?value as Record<string,unknown>:{};
  const bounded=(number:unknown,fallback:number,min:number,max:number)=>typeof number==='number'&&Number.isFinite(number)?Math.max(min,Math.min(max,number)):fallback;
  return {
    previewShare:bounded(saved.previewShare,P.preview_share,P.preview_min,P.preview_max),
    fontSize:bounded(saved.fontSize,P.notes_size,P.notes_size_min,P.notes_size_max),
    bulletsHeight:bounded(saved.bulletsHeight,P.bullets_height,P.bullets_min_height,P.bullets_max_height),
    bulletsFontSize:bounded(saved.bulletsFontSize,P.bullets_size,P.bullets_size_min,P.bullets_size_max),
  };
}
