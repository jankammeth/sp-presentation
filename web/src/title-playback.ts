// Presentation clock only. Robot coordinates always come from the archived cubics.
export class TitlePlayback {
  elapsed=0;
  private last:number|null=null;
  constructor(readonly duration:number,readonly legSeconds:number,readonly holdSeconds:number){}
  get period(){return 2*(this.legSeconds+this.holdSeconds);}
  timeAt(elapsed:number){
    const phase=Math.max(0,elapsed)%this.period,L=this.legSeconds,H=this.holdSeconds;
    if(phase<L)return this.duration*phase/L;
    if(phase<L+H)return this.duration;
    if(phase<2*L+H)return this.duration*(1-(phase-L-H)/L);
    return 0;
  }
  get time(){return this.timeAt(this.elapsed);}
  get cycle(){return Math.floor(this.elapsed/this.period);}
  history(seconds:number,samples:number){
    return Array.from({length:samples},(_,i)=>this.timeAt(this.elapsed-seconds*(1-i/(samples-1))));
  }
  reset(){this.elapsed=0;this.last=null;}
  resume(now:number){if(this.last===null)this.last=now;}
  update(now:number){
    if(this.last===null)return;
    this.elapsed+=Math.max(0,now-this.last)/1000;this.last=now;
  }
  pause(now:number){this.update(now);this.last=null;}
}
