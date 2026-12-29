// Explicit website snapshot; geometry unchanged, palette aliases only.
import theme from '../generated/theme.json';
import {buildDepthTree, type DepthTree, type ScenePrimitive} from './building-depth';
import type clip from '../../assets/building-obstacles/clip.json';
type VersatilityClip=typeof clip;
type Point=number[];
type Block={lower:Point;upper:Point;layers:number};
type Face={points:Point[];normal:Point;fill:string};
const colors=[theme.BUILDING_OBSTACLES.architecture_colors['#4d719e'],theme.BUILDING_OBSTACLES.architecture_colors['#b7795a'],theme.BUILDING_OBSTACLES.architecture_colors['#9a945b'],theme.BUILDING_OBSTACLES.architecture_colors['#8c8099']];
const trajectoryColor=theme.BUILDING_OBSTACLES.architecture_colors['#b7795a'];
const number=(v:number)=>v.toFixed(3);

function box(lower:Point,upper:Point,shades:string[]):Face[]{
  const [x0,y0,z0]=lower,[x1,y1,z1]=upper;
  return [
    {points:[[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],normal:[-1,0,0],fill:shades[0]},
    {points:[[x1,y1,z0],[x1,y0,z0],[x1,y0,z1],[x1,y1,z1]],normal:[1,0,0],fill:shades[0]},
    {points:[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],normal:[0,1,0],fill:shades[1]},
    {points:[[x1,y0,z0],[x0,y0,z0],[x0,y0,z1],[x1,y0,z1]],normal:[0,-1,0],fill:shades[1]},
    {points:[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],normal:[0,0,1],fill:shades[2]},
  ];
}

// Window panes sit within a solid frame, keeping the model legible at card size.
function facade(axis:number,plane:number,normal:number,left:number,right:number,bottom:number,top:number,fill:string):Face {
  const point=(u:number,z:number)=>axis===0?[plane,u,z]:[u,plane,z];
  return {points:[point(left,bottom),point(right,bottom),point(right,top),point(left,top)],normal:axis===0?[normal,0,0]:[0,normal,0],fill};
}

function buildingBlock(block:Block,index:number,terraceHeight:number){
  const [x0,y0,z0]=block.lower,[x1,y1,z1]=block.upper;
  const tower=index===0,roof=z1-.18;
  const shades=tower?[theme.BUILDING_OBSTACLES.architecture_colors['#aebbb9'],theme.BUILDING_OBSTACLES.architecture_colors['#d1d8d2'],theme.BUILDING_OBSTACLES.architecture_colors['#aab7b3']]:[theme.BUILDING_OBSTACLES.architecture_colors['#bdbeb2'],theme.BUILDING_OBSTACLES.architecture_colors['#deded1'],theme.BUILDING_OBSTACLES.architecture_colors['#bbbfb3']];
  const faces=box(block.lower,[x1,y1,roof],shades),details:Face[]=[];
  const top=roof-.16,upperSill=terraceHeight+.28;
  // Align the glazing to the adjoining terrace: a solid band separates the
  // ground floor from the five upper floors, leaving a clear sill above the roof.
  const levels=tower?[
    [.3,terraceHeight-.18],
    ...Array.from({length:5},(_,row)=>{
      const bottom=upperSill+row*(top-upperSill)/5;
      return [bottom,bottom+(top-upperSill)/5-.085];
    }),
  ]:[[.22,top-.03]];
  for(const axis of [0,1]){
    const u0=axis===0?y0:x0,u1=axis===0?y1:x1;
    const count=tower?3:Math.max(2,Math.round((u1-u0)/.52));
    const step=(u1-u0-.24)/count;
    for(const side of [-1,1]){
      const plane=axis===0?(side<0?x0:x1):(side<0?y0:y1);
      for(let row=0;row<levels.length;row++)for(let col=0;col<count;col++){
        const left=u0+.12+col*step,right=left+step-.065;
        const [low,high]=levels[row];
        const glass=axis===0?[theme.BUILDING_OBSTACLES.architecture_colors['#728d94'],theme.BUILDING_OBSTACLES.architecture_colors['#7d969b'],theme.BUILDING_OBSTACLES.architecture_colors['#849da1']]:[theme.BUILDING_OBSTACLES.architecture_colors['#8fa9af'],theme.BUILDING_OBSTACLES.architecture_colors['#a2b8bb'],theme.BUILDING_OBSTACLES.architecture_colors['#97b0b4']];
        details.push(facade(axis,plane,side,left,right,low,high,glass[(row+col*2)%3]));
        // A narrow dark reveal and a pale top reflection give the panes depth.
        details.push(facade(axis,plane,side,left,left+.023,low,high,axis===0?theme.BUILDING_OBSTACLES.architecture_colors['#607b82']:theme.BUILDING_OBSTACLES.architecture_colors['#7e999f']));
        details.push(facade(axis,plane,side,left+.023,right,high-.025,high,axis===0?theme.BUILDING_OBSTACLES.architecture_colors['#a2b7b7']:theme.BUILDING_OBSTACLES.architecture_colors['#c3d0cd']));
      }
    }
  }
  // An inset flat roof, a low parapet and one rooftop service unit.
  const parapet=[theme.BUILDING_OBSTACLES.architecture_colors['#b7c1bd'],theme.BUILDING_OBSTACLES.architecture_colors['#dbe0d5'],theme.BUILDING_OBSTACLES.architecture_colors['#e7e8de']];
  const roofObjects=[
    box([x0,y0,roof],[x1,y0+.085,z1],parapet),
    box([x0,y1-.085,roof],[x1,y1,z1],parapet),
    box([x0,y0+.085,roof],[x0+.085,y1-.085,z1],parapet),
    box([x1-.085,y0+.085,roof],[x1,y1-.085,z1],parapet),
  ];
  const unitLower=tower?[x0+.4,y0+.48,roof]:[x0+.28,y0+.35,roof];
  const unitUpper=[unitLower[0]+.47,unitLower[1]+.39,z1-.015];
  roofObjects.push(box(unitLower,unitUpper,[theme.BUILDING_OBSTACLES.architecture_colors['#8d9c99'],theme.BUILDING_OBSTACLES.architecture_colors['#b8c2bc'],theme.BUILDING_OBSTACLES.architecture_colors['#d5dbd2']]));
  for(let n=0;n<4;n++){
    const x=unitLower[0]+.08+n*.085;
    details.push({points:[[x,unitLower[1]+.07,unitUpper[2]],[x+.035,unitLower[1]+.07,unitUpper[2]],[x+.035,unitUpper[1]-.07,unitUpper[2]],[x,unitUpper[1]-.07,unitUpper[2]]],normal:[0,0,1],fill:theme.BUILDING_OBSTACLES.architecture_colors['#7b8d8a']});
  }
  return {faces,details,roofObjects};
}

function faceBounds(face:Face){
  return {lower:[0,1,2].map(i=>Math.min(...face.points.map(p=>p[i]))),upper:[0,1,2].map(i=>Math.max(...face.points.map(p=>p[i])))};
}

function faceRectangle(face:Face,lower:Point,upper:Point):Face {
  const axis=face.normal.findIndex(n=>n!==0),[u,v]=[0,1,2].filter(i=>i!==axis);
  const points=[[lower[u],lower[v]],[upper[u],lower[v]],[upper[u],upper[v]],[lower[u],upper[v]]].map(([a,b])=>{
    const p=[...lower];p[u]=a;p[v]=b;return p;
  });
  return {...face,points};
}

function detailOnFace(detail:Face,face:Face):Face[]{
  const axis=face.normal.findIndex(n=>n!==0);
  if(detail.normal[axis]!==face.normal[axis]||Math.abs(detail.points[0][axis]-face.points[0][axis])>1e-8)return [];
  const a=faceBounds(detail),b=faceBounds(face);
  const low=a.lower.map((v,i)=>Math.max(v,b.lower[i])),high=a.upper.map((v,i)=>Math.min(v,b.upper[i]));
  if([0,1,2].some(i=>i!==axis&&high[i]-low[i]<1e-8))return [];
  return [faceRectangle(detail,low,high)];
}

const architectureCache=new WeakMap<object,DepthTree>();

function polygon(face:Face,part:string,opaque=true):ScenePrimitive {
  return {...face,attributes:`fill="${face.fill}" stroke="none"`,opaque,part};
}
function segments(points:Point[],attributes:string,closed=false,part?:string):ScenePrimitive[]{
  return Array.from({length:points.length-(closed?0:1)},(_,i)=>({points:[points[i],points[(i+1)%points.length]],attributes,part}));
}
function circle(center:Point,radius:number,u:Point,v:Point,count=48):Point[]{
  return Array.from({length:count},(_,i)=>center.map((p,j)=>p+radius*(u[j]*Math.cos(i*2*Math.PI/count)+v[j]*Math.sin(i*2*Math.PI/count))));
}

export function architecture(clip:VersatilityClip){
  if(!('building' in clip))throw new Error('The obstacle scene requires building geometry');
  const cached=architectureCache.get(clip);
  if(cached)return cached;
  const primitives:ScenePrimitive[]=[];
  const addFaces=(faces:Face[],part:string,details:Face[]=[])=>{
    for(const face of faces){
      primitives.push(polygon(face,part));
      for(const detail of details.flatMap(d=>detailOnFace(d,face)))primitives.push(polygon(detail,part));
    }
  };
  addFaces(box([-2.65,-1.85,-.13],[2.05,2.15,0],[theme.BUILDING_OBSTACLES.architecture_colors['#c8cbc0'],theme.BUILDING_OBSTACLES.architecture_colors['#d0d2c6'],theme.BUILDING_OBSTACLES.architecture_colors['#e1e1d7']]),'base');
  const paving='fill="none" stroke="#c5c9bf" stroke-width=".35" opacity=".65"';
  for(let x=-2.65+.55;x<2.05;x+=.55)primitives.push(...segments([[x,-1.85,.002],[x,2.15,.002]],paving));
  for(let y=-1.85+.55;y<2.15;y+=.55)primitives.push(...segments([[-2.65,y,.002],[2.05,y,.002]],paving));
  primitives.push(polygon({points:[[-.45,1.35,.004],[.5,1.35,.004],[.5,2.15,.004],[-.45,2.15,.004]],normal:[0,0,1],fill:theme.BUILDING_OBSTACLES.architecture_colors['#ebe9df']},'walk'));
  for(const y of [1.62,1.89])primitives.push(...segments([[-.45,y,.005],[.5,y,.005]],'stroke="#c5c9bf" stroke-width=".45"'));
  const shadow=[[-1.8,-.1,.008],[-.6,-.1,.008],[-.6,-1.1,.008],[1.32,-.9,.008],[1.65,1.8,.008],[-1.6,1.65,.008]];
  // Convex pieces keep every BSP split unambiguous, including this L-shaped shadow.
  for(const [a,b] of [[2,3],[3,4],[4,5],[5,0]])primitives.push({points:[shadow[1],shadow[a],shadow[b]],normal:[0,0,1],attributes:'class="versatility-building-shadow"',part:'shadow'});
  for(const [x,y,width,depth] of [[-2.35,.55,.32,.95],[1.5,-1.35,.28,.9]]){
    addFaces(box([x,y,0],[x+width,y+depth,.12],[theme.BUILDING_OBSTACLES.architecture_colors['#a5aca0'],theme.BUILDING_OBSTACLES.architecture_colors['#b9c0b2'],theme.BUILDING_OBSTACLES.architecture_colors['#ccd0c1']]),'planter');
    addFaces(box([x+.045,y+.045,.12],[x+width-.045,y+depth-.045,.24],[theme.BUILDING_OBSTACLES.architecture_colors['#879782'],theme.BUILDING_OBSTACLES.architecture_colors['#9eac93'],theme.BUILDING_OBSTACLES.architecture_colors['#b3bfa5']]),'plant');
  }
  clip.building.blocks.forEach((geometry,index)=>{
    const block=buildingBlock(geometry,index,clip.building.blocks[1].upper[2]-.18);
    addFaces(block.faces,index===0?'tower':'wing',block.details);
    for(const object of block.roofObjects)addFaces(object,'roof',block.details);
  });
  const tree=buildDepthTree(primitives)!;
  architectureCache.set(clip,tree);
  return tree;
}

