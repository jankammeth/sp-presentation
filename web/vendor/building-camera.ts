/** The same orthographic convention used by the spatial motion cards. */
export function buildingLayout(progress=.43) {
  const azimuth=-.68+(progress-.43)*Math.PI, elevation=.4, scale=36;
  const ca=Math.cos(azimuth),sa=Math.sin(azimuth),se=Math.sin(elevation),ce=Math.cos(elevation);
  return {scale,azimuth,direction:[sa*ce,ca*ce,se],depth:(p:number[])=>sa*p[0]+ca*p[1],
    cameraDepth:(p:number[])=>(sa*p[0]+ca*p[1])*ce+(p[2]??0)*se,
    planeMatrix:[ca,se*sa,-sa,se*ca],
    project:(p:number[])=>[160+(ca*p[0]-sa*p[1])*scale,255+((sa*p[0]+ca*p[1])*se-(p[2]??0)*ce)*scale]};
}
