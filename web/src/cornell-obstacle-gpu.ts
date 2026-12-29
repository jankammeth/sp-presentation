/** Small native WebGL2 surface pass, composited into the existing Canvas scene. */
import theme from '../generated/theme.json';
const B=theme.BUILDING_OBSTACLES,S=theme.CORNELL_OBSTACLES;
const vertexHeader=`#version 300 es
precision highp float;
uniform vec4 frame;
vec4 screenPosition(vec2 p,float z){return vec4(2.0*(p-frame.xy)/frame.zw*vec2(1,-1)+vec2(-1,1),-z/10.0,1);}
`;
const maskVertex=vertexHeader+`
layout(location=0) in vec4 point;
out float actor;
void main(){gl_Position=screenPosition(point.xy,point.z);actor=point.w;}`;
const maskFragment=`#version 300 es
precision highp float;
in float actor;
out vec4 color;
void main(){color=vec4(actor,0,0,1);}`;
const sphereVertex=vertexHeader+`
layout(location=0) in vec4 sphere;
layout(location=1) in vec2 corner;
out vec2 disk;
flat out vec2 depthRadius;
void main(){disk=corner;depthRadius=vec2(sphere.z,sphere.w/${B.scale.toFixed(1)});gl_Position=screenPosition(sphere.xy+corner*sphere.w,sphere.z);}`;
const sphereFragment=`#version 300 es
precision highp float;
in vec2 disk;
flat in vec2 depthRadius;
uniform sampler2D sceneDepth;
uniform sampler2D sceneMask;
uniform vec2 resolution;
uniform vec3 light;
uniform vec3 shadowColor;
uniform vec3 highlightColor;
out vec4 color;
void main(){
  float q=dot(disk,disk);if(q>=1.0)discard;
  vec3 n=vec3(disk,sqrt(1.0-q));
  float depth=(10.0-depthRadius.x-depthRadius.y*n.z)/20.0;
  vec2 uv=gl_FragCoord.xy/resolution;
  if(texture(sceneMask,uv).r>0.5 && depth>texture(sceneDepth,uv).r+0.00001)discard;
  gl_FragDepth=depth;
  float diffuse=max(0.0,dot(n,light));
  float specular=${S.cover_specular}*pow(max(0.0,dot(n,normalize(light+vec3(0,0,1)))),${S.cover_shininess.toFixed(1)});
  vec3 lit=mix(shadowColor,highlightColor,${S.cover_ambient}+(1.0-${S.cover_ambient})*diffuse)+vec3(specular);
  float alpha=smoothstep(0.0,fwidth(q)*1.25,1.0-q);
  color=vec4(lit*alpha,alpha);
}`;

export type ProjectedSphere={screen:number[];depth:number;radius:number};
export function createObstacleGpu(){
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(S.scene_clip[2]*S.cover_raster_scale);canvas.height=Math.ceil(S.scene_clip[3]*S.cover_raster_scale);
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true});
  if(!gl)return null;
  const program=(vertex:string,fragment:string)=>{
    const shader=(type:number,source:string)=>{
      const s=gl.createShader(type)!;gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)??'Sphere shader compilation failed');return s;
    };
    const p=gl.createProgram()!;const v=shader(gl.VERTEX_SHADER,vertex),f=shader(gl.FRAGMENT_SHADER,fragment);
    gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)??'Sphere shader link failed');return p;
  };
  const maskProgram=program(maskVertex,maskFragment),sphereProgram=program(sphereVertex,sphereFragment);
  const texture=(depth:boolean)=>{
    const t=gl.createTexture()!;gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,canvas.width,canvas.height,0,depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);return t;
  };
  const depthTexture=texture(true),maskTexture=texture(false),fbo=gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depthTexture,0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,maskTexture,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Incomplete sphere depth framebuffer');
  const maskBuffer=gl.createBuffer()!,sphereBuffer=gl.createBuffer()!;
  let lost=false;canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;});
  const use=(p:WebGLProgram)=>{gl.useProgram(p);gl.uniform4fv(gl.getUniformLocation(p,'frame'),S.scene_clip);};
  use(sphereProgram);
  const length=Math.hypot(...S.cover_light);
  gl.uniform3fv(gl.getUniformLocation(sphereProgram,'light'),S.cover_light.map(v=>v/length));
  gl.uniform3fv(gl.getUniformLocation(sphereProgram,'shadowColor'),S.cover_shadow.map(v=>v/255));
  gl.uniform3fv(gl.getUniformLocation(sphereProgram,'highlightColor'),S.cover_highlight.map(v=>v/255));
  gl.uniform2f(gl.getUniformLocation(sphereProgram,'resolution'),canvas.width,canvas.height);
  gl.uniform1i(gl.getUniformLocation(sphereProgram,'sceneDepth'),0);gl.uniform1i(gl.getUniformLocation(sphereProgram,'sceneMask'),1);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  let sphereData=new Float32Array(0);
  return {canvas,draw(geometry:Float32Array,spheres:ProjectedSphere[]){
    if(lost||gl.isContextLost())return false;
    gl.viewport(0,0,canvas.width,canvas.height);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    use(maskProgram);gl.bindBuffer(gl.ARRAY_BUFFER,maskBuffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STREAM_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.disableVertexAttribArray(1);
    gl.drawArrays(gl.TRIANGLES,0,geometry.length/4);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    use(sphereProgram);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depthTexture);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,maskTexture);
    if(sphereData.length!==spheres.length*36)sphereData=new Float32Array(spheres.length*36);
    let k=0;for(const s of spheres)for(const corner of corners){sphereData.set([s.screen[0],s.screen[1],s.depth,s.radius*B.scale,...corner],k);k+=6;}
    gl.bindBuffer(gl.ARRAY_BUFFER,sphereBuffer);gl.bufferData(gl.ARRAY_BUFFER,sphereData,gl.STREAM_DRAW);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
    gl.drawArrays(gl.TRIANGLES,0,spheres.length*6);return true;
  }};
}
