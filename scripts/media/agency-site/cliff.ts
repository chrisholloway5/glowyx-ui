import type { Model } from "./kit.ts";

/**
 * Two hundred and fourteen steps down to a beach. The cliff is what offices make cliffs of: sheets of card, each
 * cut along a line of the map. One unit is four metres here, so the steps are too fine to see, as they are from the sea.
 */
export const cliff: Model = {
  paper: [0.29, 0.315, 0.33],
  sun: [-0.62, 0.7, 0.5],
  code: `
/* How high the land is, in units. It falls towards z, and the bay cuts into it. */
float land(vec2 q){ float edge=q.y-1.2*sin(q.x*.42+.6)-.55*sin(q.x*1.13+2.)-.22*sin(q.x*2.9)+.10*sin(q.x*6.1+1.)-1.4*exp(-dot(q-vec2(1.,.6),q-vec2(1.,.6))*.05);
  float up=smoothstep(3.2,-4.6,edge); return 9.*up+.25*sin(q.x*.9+q.y*.7)*up; }
float sheets(vec3 p, float t){ float low=-1.2; float i=clamp(floor(p.y/t),0.,36.); float d=99.;
  for(float k=-1.;k<=1.;k++){ float n=clamp(i+k,0.,36.); float in2=((n+.35)*t-land(p.xz))*.38; vec2 w=vec2(in2,abs(p.y-(n+.5)*t)-t*.5); d=min(d,length(max(w,0.))+min(max(w.x,w.y),0.)); }
  return d; }
/* One flight between two landings: a slab with fine teeth on it, and its rail. */
void flight(vec3 p, vec3 a, vec3 b, inout vec2 all){
  vec3 ab=b-a; float L=length(ab.xz); vec2 d2=ab.xz/L; vec3 q=p-a; vec2 h=vec2(dot(q.xz,d2),dot(q.xz,vec2(-d2.y,d2.x))); float s=ab.y/L;
  float on=q.y-h.x*s; float far=max(max(-h.x-.2,h.x-L-.2),max(abs(h.y)-.3,abs(on)-.6)); if(far>.5){ if(far<all.x) all=vec2(far,CARD); return; }
  float tooth=.055*(1.-fract(h.x/.075))*s; vec3 w=vec3(h.x-L*.5,on+.05-tooth*.5,h.y); put(all,box(w,vec3(L*.5,.055,.21),.004)*.7,CARD);
  for(float k=-1.;k<=1.;k+=2.){ vec3 u=vec3(h.x,q.y,h.y-.2*k); put(all,rod(u,vec3(0.,.29,0.),vec3(L,ab.y+.29,0.),.019),LIME); float at=clamp(floor(h.x/.55+.5)*.55,0.,L); put(all,rod(u,vec3(at,at*s,0.),vec3(at,at*s+.29,0.),.010),LIME); } }
void landing(vec3 p, vec3 c, inout vec2 all){ vec3 q=p-c; put(all,box(q-vec3(0.,-.045,0.),vec3(.34,.05,.34),.01),CARD); put(all,rod(q,vec3(.27,0.,.27),vec3(.27,-1.3,.27),.028),WOOD); put(all,rod(q,vec3(-.27,0.,.27),vec3(-.27,-1.3,.27),.028),WOOD); }
const vec3 WAY[9]=vec3[9](vec3(-3.60,8.75,-5.42),vec3(-1.20,7.75,0.74),vec3(1.10,6.75,1.61),vec3(3.20,5.70,1.04),vec3(1.20,4.70,2.54),vec3(-1.00,3.65,2.40),vec3(-3.10,2.60,0.01),vec3(-1.10,1.55,3.37),vec3(1.00,0.42,4.86));
void model(vec3 p, inout vec2 all){
  put(all,sheets(p,.30)*.7,CARD);
  float sea=p.y-.05; if(p.z>1.) put(all,max(block(p,vec3(-13.,-.02,-3.),vec3(13.,.10,9.)),-(p.z-4.1-1.2*sin(p.x*.42+.6))),20.);
  for(int i=0;i<8;i++) flight(p,WAY[i],WAY[i+1],all);
  for(int i=1;i<8;i++) landing(p,WAY[i],all);
  vec3 a=p-WAY[3]-vec3(-.05,0.,.05); a.xz*=turn(2.4); person(a,.44,.1,INK,all);
  a=p-mix(WAY[5],WAY[6],.45); a.xz*=turn(-2.75); person(a,.44,.34,LIME,all);
  a=p-mix(WAY[1],WAY[2],.55); person(a,.44,.34,INK,all);
  a=p-vec3(2.2,.30,5.0); a.xz*=turn(-1.3); person(a,.44,.2,CLOTH,all); a=p-vec3(2.6,.30,5.15); a.xz*=turn(-1.2); person(a,.30,.2,LIME,all);
  /* A house on top, and a few trees that the wind has bent. */
  vec3 h=p-vec3(5.6,9.7,-5.6); put(all,block(h,vec3(-1.1,-1.5,-.7),vec3(1.1,.75,.7)),CARD); vec2 g=vec2(abs(h.z),h.y-.75); put(all,max(max(dot(g,normalize(vec2(.62,.7)))-.50,-g.y),abs(h.x)-1.12),INK);
  for(int i=0;i<5;i++){ vec3 t=p-vec3(-6.6+float(i)*1.15+step(3.,float(i))*3.2,8.8,-5.6-1.6*hash(vec3(float(i),4.,2.))); tree(t,1.25+.6*hash(vec3(float(i),3.,5.)),all); } }
void paint(float id, vec3 p, inout Stuff s){ s.colour=vec3(.10,.135,.155); s.rough=.12; s.shine=1.1; }
`,
};
