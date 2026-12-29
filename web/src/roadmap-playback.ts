// Conceptual camera/route timing only. No robot motion or solver state is involved.
export const roadmapStages=['focus','bachelor','iros','prototype','semester'] as const;
type Frame={camera:number[];levels:number[]};
const smooth=(t:number)=>t*t*(3-2*t);
export class RoadmapPlayback {
  stage=0;playing=false;
  private started=0;
  private from:Frame;
  private current:Frame;
  constructor(private cameras:number[][],private seconds:number){
    this.current=this.held(0);this.from=this.current;
  }
  private held(stage:number):Frame {
    return {camera:[...this.cameras[stage]],levels:roadmapStages.map((_,i)=>i<=stage?1:0)};
  }
  get frame(){return this.current;}
  reset(){this.select(0);}
  select(stage:number){this.stage=stage;this.current=this.held(stage);this.from=this.current;this.playing=false;}
  update(now:number){
    if(!this.playing)return;
    const u=Math.min(1,Math.max(0,(now-this.started)/(1000*this.seconds))),s=smooth(u),target=this.held(this.stage);
    this.current={camera:target.camera.map((v,i)=>this.from.camera[i]+s*(v-this.from.camera[i])),
      levels:target.levels.map((v,i)=>this.from.levels[i]+s*(v-this.from.levels[i]))};
    if(u===1)this.select(this.stage);
  }
  forward(now:number,animate=true):'hold'|'next'{
    if(this.playing){this.select(this.stage);return 'hold';}
    if(this.stage===roadmapStages.length-1)return 'next';
    this.from=this.current;this.stage++;this.started=now;this.playing=animate;
    if(!animate)this.select(this.stage);
    return 'hold';
  }
  back():'hold'|'previous'{
    if(this.stage===0)return 'previous';
    this.select(this.stage-1);return 'hold';
  }
  pause(){if(this.playing)this.select(this.stage);}
}
