import type { Model } from "./kit.ts";

/** Seventy-one steps round an old water tower, to a room where the tank was. */
export const waterTower: Model = {
  paper: [0.155, 0.165, 0.175],
  sun: [-0.66, 0.62, 0.42],
  back: 14,
  code: `
#define TURN 42.
/* A stair that winds round an upright line: n steps, each r high, the first at the angle 0. */
void winding(vec3 p, float n, float r, float inner, float outer, inout vec2 all){
  float rad=length(p.xz); float H=n*r; float near=max(max(rad-outer-.12,inner-rad-.1),max(-p.y-.1,p.y-H-1.3)); if(near>.6){ if(near<all.x) all=vec2(near,CARD); return; }
  float da=6.2831853/TURN; float a=atan(p.z,p.x); float f=a/da; float k=f+TURN*floor((p.y/r-f)/TURN+.62);
  for(float turnn=-1.;turnn<=0.;turnn++){ float kk=k+turnn*TURN; float c=clamp(floor(kk+.5),0.,n-1.);
    for(float i=-1.;i<=1.;i++){ float s=clamp(c+i,0.,n-1.); float ang=s*da; vec2 q=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*p.xz; float y=p.y-(s+1.)*r;
      float w=q.x*da*.56; float d=max(abs(q.y)-w,max(abs(y+.03)-.035,max(q.x-outer,inner-q.x))); put(all,d*.8,CARD);
      if(mod(s,4.)<.5) put(all,rod(vec3(q.x,y,q.y),vec3(outer-.05,0.,0.),vec3(outer-.05,.95,0.),.016),LIME); }
    /* The rail follows the steps without any. */
    float kc=clamp(kk,0.,n-1.); float y=p.y-(kc+1.)*r-.95; float over=max(kk-(n-1.),-kk)*da*outer; float d=length(vec3(rad-(outer-.05),y,max(over,0.)))-.03; put(all,d*.75,LIME);
    float s2=length(vec3(max(abs(rad-(outer-.07))-.02,0.),max(abs(y+1.07)-.09,0.),max(over,0.)))-.006; put(all,s2*.75,CARD); } }
void model(vec3 p, inout vec2 all){
  p.xz*=turn(.55);
  float rad=length(p.xz);
  /* The shaft, of brick, and the tank on it. */
  float shaft=max(rad-1.42,abs(p.y-6.2)-6.2); if(shaft<.3){ float a=atan(p.z,p.x)*1.42; float row=floor(p.y/.115); vec2 b=vec2(fract(a/.30+.5*mod(row,2.)),fract(p.y/.115)); shaft+=.010*(1.-smoothstep(.0,.10,min(min(b.x,1.-b.x)*2.6,min(b.y,1.-b.y)))); } put(all,shaft*.8,20.);
  put(all,cone(p,vec3(0.,12.2,0.),vec3(0.,13.3,0.),1.45,2.75)+.0,CARD); 
  float tank=max(rad-2.75,abs(p.y-14.6)-1.5); float win=max(abs(fract(atan(p.z,p.x)/6.2831853*12.)-.5)*rad*.5236-.52,abs(p.y-14.75)-.92); put(all,max(tank,-max(win,2.62-rad))*.8,CARD); put(all,max(rad-2.6,abs(p.y-14.6)-1.4),PANE);
  put(all,max(dot(vec2(rad,p.y-16.1),normalize(vec2(1.25,2.95)))-1.15,16.1-p.y)*.9,INK); put(all,max(rad-2.98,abs(p.y-16.12)-.06),INK);
  winding(p,71.,.172,1.46,2.55,all);
  /* The door below, and a wood round it. */
  vec3 q=p; q.xz*=turn(1.2); put(all,box(q-vec3(1.40,1.05,0.),vec3(.06,1.05,.48),.01),INK);
  for(int i=0;i<9;i++){ float f=float(i); float a=f*2.4+.5, d=4.4+2.3*hash(vec3(f,1.,2.)); vec3 t=p-vec3(cos(a)*d,0.,sin(a)*d); tree(t,2.2+1.9*hash(vec3(f,5.,3.)),all); }
  vec3 a=p-vec3(3.7,0.,1.6); a.xz*=turn(2.6); person(a,1.72,.34,LIME,all); a=p-vec3(4.2,0.,1.9); a.xz*=turn(2.5); person(a,1.62,.3,INK,all);
  { float s=33., ang=s*6.2831853/TURN; vec3 c=p-vec3(cos(ang)*2.05,(s+1.)*.172,sin(ang)*2.05); c.xz*=turn(-ang-1.57); c.xz=vec2(c.x,c.z); person(c,1.7,.3,INK,all); }
  { float s=38.4, ang=s*6.2831853/TURN; vec3 c=p-vec3(cos(ang)*2.05,(s+1.)*.172,sin(ang)*2.05); c.xz*=turn(-ang-1.57); person(c,1.66,.3,LIME,all); } }
void paint(float id, vec3 p, inout Stuff s){ s.colour=vec3(.40,.385,.365)*(.86+.28*hash(floor(vec3(atan(p.z,p.x)*4.73,p.y/.115,1.)))); }
`,
};
