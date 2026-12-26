import type { Model } from "./kit.ts";

/** Where the office is: halfway up a lane of steps, behind the only door in it that is lime. */
export const ourLane: Model = {
  paper: [0.3, 0.31, 0.315],
  sun: [-0.42, 0.74, 0.62],
  back: 12,
  code: `
void front(vec3 p, float x, float w, float foot, float top, float seed, inout vec2 all){
  vec3 q=p-vec3(x,0.,0.); float near=block(q,vec3(0.,foot-3.,-3.2),vec3(w,top+1.6,0.1)); if(near>.8){ if(near<all.x) all=vec2(near,CARD); return; }
  float body=block(q,vec3(0.02,foot-3.,-3.),vec3(w-.02,top,0.));
  float n=floor(w/1.25), first=foot+2.75, high=1.95; float open=max(windows(q.xy-vec2(.1,first),vec2(.68,1.24),vec2((w-.2)/n,high),vec2(n,max(1.,floor((top-first+.1)/high)))),-q.z-.14);
  put(all,max(body,-open)*.85,CARD); put(all,block(q,vec3(.1,foot,-2.9),vec3(w-.1,top-.2,-.12)),PANE);
  vec2 g=vec2(abs(q.z+1.5)-1.5,q.y-top); put(all,max(max(dot(g,normalize(vec2(.75,1.)))-.0,-g.y),max(-q.x-.02,q.x-w-.02))*.8,seed>.5?INK:GREY); }
void model(vec3 p, inout vec2 all){
  float r=.165, g=.32;
  /* The lane goes up in three flights, with a landing before each door. */
  put(all,steps(p-vec3(-7.2,0.,.02),8.,r,g,3.,0.),CARD);
  put(all,block(p,vec3(-4.66,-.1,.0),vec3(-2.2,1.32,3.02)),CARD);
  put(all,steps(p-vec3(-2.2,1.32,.02),10.,r,g,3.,0.),CARD); put(all,block(p,vec3(-2.2,-.1,.02),vec3(9.8,1.32,3.02)),CARD);
  put(all,block(p,vec3(1.,.0,.0),vec3(3.6,2.97,3.02)),CARD);
  put(all,steps(p-vec3(3.6,2.97,.02),8.,r,g,3.,0.),CARD); put(all,block(p,vec3(3.6,.0,.02),vec3(9.8,2.97,3.02)),CARD); put(all,block(p,vec3(6.14,.0,.0),vec3(9.8,4.29,3.02)),CARD);
  put(all,rail(p-vec3(-7.2,0.,0.),8.,r,g,2.9,4.),LIME); put(all,rail(p-vec3(-2.2,1.32,0.),10.,r,g,2.9,5.),LIME); put(all,rail(p-vec3(3.6,2.97,0.),8.,r,g,2.9,4.),LIME);
  put(all,min(rod(p,vec3(-4.8,2.24,2.9),vec3(-2.04,2.40,2.9),.032),rod(p,vec3(.84,3.89,2.9),vec3(3.76,4.05,2.9),.032)),LIME);
  front(p,-7.4,4.0,0.4,6.0,.2,all); front(p,-3.4,4.2,1.32,7.4,.9,all); front(p,.8,3.7,2.97,8.6,.3,all); front(p,4.5,5.2,4.29,10.2,.8,all);
  /* Three doors. Ours is the one in the middle, with the shop window beside it. */
  put(all,box(p-vec3(-3.95,2.32,0.),vec3(.46,1.02,.05),.01),INK);
  { vec3 q=p-vec3(1.62,4.02,.02); float d=box(q,vec3(.50,1.05,.06),.01); d=max(d,-block(q,vec3(-.32,.12,.03),vec3(.32,.82,.2))); put(all,d,LIME); put(all,ball(q-vec3(.36,-.08,.09),.04),INK); }
  put(all,block(p,vec3(2.42,3.42,-.02),vec3(4.0,5.0,.035)),PANE); put(all,max(block(p,vec3(2.34,3.34,-.02),vec3(4.08,5.08,.09)),-block(p,vec3(2.42,3.42,-.1),vec3(4.0,5.0,.2))),INK);
  put(all,box(p-vec3(7.5,5.33,0.),vec3(.46,1.03,.05),.01),INK);
  /* A lamp, a sign with a step on it. */
  put(all,rod(p,vec3(.92,5.62,0.),vec3(.92,5.62,.75),.022),INK); { vec3 q=p-vec3(.92,5.24,.55); float d=box(q,vec3(.03,.32,.32),.01); put(all,d,LIME); put(all,max(min(block(q,vec3(-.05,-.2,-.2),vec3(.05,-.07,.2)),min(block(q,vec3(-.05,-.2,-.07),vec3(.05,.06,.2)),block(q,vec3(-.05,-.2,.07),vec3(.05,.19,.2)))),-9.),INK); }
  for(int i=0;i<3;i++){ vec3 t=p-(i==0?vec3(-2.75,1.32,.45):i==1?vec3(4.25,2.97,.42):vec3(6.6,4.29,.42)); if(i==1) t.x+=9.; put(all,max(length(t.xz)-.22-.1*t.y,abs(t.y-.2)-.2)*.9,INK); tree(t-vec3(0.,.35,0.),1.25+.2*float(i),all); }
  vec3 a=p-vec3(-.45,1.32+6.*r,1.55); person(a,1.70,.34,LIME,all); a=p-vec3(1.7,2.97,1.2); a.xz*=turn(1.45); person(a,1.62,.08,INK,all); a=p-vec3(4.95,2.97+5.*r,1.9); a.x=-a.x; person(a,1.76,.34,CLOTH,all);
  a=p-vec3(-6.0,4.*r,1.8); person(a,1.72,.34,INK,all); }
void paint(float id, vec3 p, inout Stuff s){}
`,
};
