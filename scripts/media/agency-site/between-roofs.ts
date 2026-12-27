import type { Model } from "./kit.ts";

/** Nine steps from one roof to the next, where two houses share a garden. */
export const betweenRoofs: Model = {
  paper: [0.3, 0.32, 0.33],
  code: `
void house(vec3 p, vec3 b, float ridge, inout vec2 all){
  float near=box(p-vec3(0.,b.y*.5,0.),vec3(b.x+.3,b.y*.5+2.,b.z+.3),0.); if(near>1.){ if(near<all.x) all=vec2(near,CARD); return; }
  float body=block(p,vec3(-b.x,0.,-b.z),vec3(b.x,b.y,b.z));
  /* Windows are cut out, with something dark behind them. */
  float n=floor(b.y/2.2); float open=max(windows(p.xy-vec2(-b.x+.4,.55),vec2(.78,1.28),vec2((b.x*2.-.8)/3.,(b.y-.9)/n),vec2(3.,n)),-p.z+b.z-.12);
  put(all,max(body,-open)*.8,CARD); put(all,block(p,vec3(-b.x+.1,.1,-b.z+.1),vec3(b.x-.1,b.y-.3,b.z-.1)),PANE);
  /* A wall round the flat roof. */
  float round=max(block(p,vec3(-b.x-.05,b.y-.1,-b.z-.05),vec3(b.x+.05,b.y+.34,b.z+.05)),-block(p,vec3(-b.x+.12,b.y,-b.z+.12),vec3(b.x-.12,b.y+1.,b.z-.12)));
  put(all,round,CARD); }
void model(vec3 p, inout vec2 all){
  house(p-vec3(-4.35,0.,0.),vec3(2.9,5.2,2.4),0.,all);
  vec3 q=p-vec3(3.55,0.,-.3); house(q,vec3(2.6,6.73,2.4),0.,all);
  /* The nine steps, 17 cm high and 29 deep, over the gap. */
  q=p-vec3(-1.61,5.2,-.55); put(all,steps(q,9.,.17,.29,1.,.06),CARD);
  put(all,slab(q-vec3(0.,-.02,.12),9.,.17,.29,.76,.10),CARD);
  put(all,rail(q,9.,.17,.29,.0,4.),LIME); put(all,rail(q,9.,.17,.29,1.,4.),LIME);
  /* Who shares it. */
  vec3 a=p-vec3(-.40,5.88,-.02); person(a,1.70,.34,LIME,all);
  a=p-vec3(3.3,6.73,.9); a.xz*=turn(2.6); person(a,1.62,.1,CLOTH,all);
  /* What grows there. */
  for(int i=0;i<4;i++){ vec3 t=p-vec3(-6.3+float(i)*.92,5.2,i==1?1.35:-1.5); put(all,block(t,vec3(-.34,0.,-.34),vec3(.34,.42,.34)),i==2?GREY:WOOD); tree(t-vec3(0.,.4,0.),1.15+.5*hash(vec3(float(i),2.,3.)),all); }
  for(int i=0;i<3;i++){ vec3 t=p-vec3(2.2+float(i)*1.35,6.73,-2.0); put(all,block(t,vec3(-.5,0.,-.28),vec3(.5,.36,.28)),WOOD); tree(t-vec3(0.,.3,0.),1.05+.55*hash(vec3(float(i),7.,1.)),all); }
  vec3 b=p-vec3(-4.6,5.2,1.2); put(all,min(block(b,vec3(-.9,.40,-.2),vec3(.9,.46,.2)),min(block(b,vec3(-.8,0.,-.18),vec3(-.7,.4,.18)),block(b,vec3(.7,0.,-.18),vec3(.8,.4,.18)))),WOOD);
  tree(p-vec3(-.55,0.,1.6),3.2,all); tree(p-vec3(-8.4,0.,1.2),2.6,all);
  a=p-vec3(.5,0.,2.6); a.xz*=turn(-1.9); person(a,1.72,.4,INK,all);
}
void paint(float id, vec3 p, inout Stuff s){}
`,
};
