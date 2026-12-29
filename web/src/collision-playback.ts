import {scene,timing} from './model';
import {encounterPassFrame} from '../vendor/website-math';
import theme from '../generated/theme.json';

// The website's first pass, stopped at its unconstrained closest approach.
// Physical time, camera motion and rotor phase always share this clock.
export const collisionSeconds=timing.events[0]/scene.duration*timing.flightSeconds;
export const collisionPlaybackSpeed=theme.COLLISION_VIEW.playback_speed;
export function collisionFrame(elapsed:number) {
  return encounterPassFrame(timing,0,Math.min(collisionSeconds,Math.max(0,elapsed))/timing.passSeconds);
}

/** Presenter clock, independent of Canvas, Reveal and requestAnimationFrame. */
export class CollisionPlayback {
  elapsed=0;
  playing=false;
  private last=0;
  get complete(){return this.elapsed>=collisionSeconds;}
  update(now:number){
    if(this.playing){
      this.elapsed=Math.min(collisionSeconds,this.elapsed+Math.max(0,now-this.last)/1000*collisionPlaybackSpeed);
      this.last=now;
      if(this.complete)this.playing=false;
    }
  }
  reset(){this.elapsed=0;this.playing=false;}
  hold(){this.elapsed=collisionSeconds;this.playing=false;}
  resume(now:number){if(!this.complete){this.last=now;this.playing=true;}}
  pause(now:number){this.update(now);this.playing=false;}
  forward(){
    this.hold();return 'advance' as const;
  }
}
