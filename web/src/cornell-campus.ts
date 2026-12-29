import theme from '../generated/theme.json';
import {buildDepthTree,type ScenePrimitive} from '../vendor/building-depth';
import {cornellCorridor} from './cornell-corridor-model';

// At campus scale, a continuous window band per floor reads better than panes.
const blocks=cornellCorridor.building.blocks;
const colors=theme.CORNELL_OBSTACLES.campus_colors;
function campusGeometry(){
  const faces:ScenePrimitive[]=[];
  function face(points:number[][],normal:number[],fill:string,part='wing'){
    faces.push({points,normal,attributes:`fill="${fill}"`,part,opaque:true});
  }
  const xmin=Math.min(...blocks.map(b=>b.lower[0]))-.4,xmax=Math.max(...blocks.map(b=>b.upper[0]))+.4;
  const ymin=Math.min(...blocks.map(b=>b.lower[1]))-.4,ymax=Math.max(...blocks.map(b=>b.upper[1]))+.4;
  face([[xmin,ymin,0],[xmax,ymin,0],[xmax,ymax,0],[xmin,ymax,0]],[0,0,1],colors.paving,'base');
  for(const {lower,upper} of blocks){
    for(const axis of [0,1]){
      const other=1-axis;
      for(const side of [-1,1]){
        const plane=side<0?lower[axis]:upper[axis],normal=[0,0,0];normal[axis]=side;
        const point=(along:number,z:number)=>axis===0?[plane,along,z]:[along,plane,z];
        const panel=(lo:number,hi:number,bottom:number,top:number,color:string)=>
          face([point(lo,bottom),point(hi,bottom),point(hi,top),point(lo,top)],normal,color);
        panel(lower[other],upper[other],lower[2],upper[2],colors.wall[axis]);
        const floors=Math.max(1,Math.round((upper[2]-lower[2])/.86));
        for(let floor=0;floor<floors;floor++){
          const h=(upper[2]-lower[2])/floors,z=lower[2]+floor*h;
          panel(lower[other]+.12,upper[other]-.12,z+.21*h,z+.73*h,colors.glass[axis]);
        }
      }
    }
    const [x,y]=lower,[X,Y,z]=upper;
    face([[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],[0,0,1],colors.trim,'roof');
    face([[x+.11,y+.11,z],[X-.11,y+.11,z],[X-.11,Y-.11,z],[x+.11,Y-.11,z]],
      [0,0,1],colors.roof,'roof');
  }
  return buildDepthTree(faces);
}
export const cornellCampus=campusGeometry();
