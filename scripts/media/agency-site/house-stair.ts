import type { Model } from "./kit.ts";

/** A house in a row, cut open. Fifteen steps stand where thirteen were, which were too steep. */
export const houseStair: Model = {
  paper: [0.345, 0.32, 0.3],
  sun: [-0.35, 0.72, 0.75],
  back: 9,
  code: `
void model(vec3 p, inout vec2 all){
  float r=.182, g=.266;
  /* Floors, walls and the roof, all of card. The side towards us is open. */
  float shell=max(block(p,vec3(-3.4,0.,-2.2),vec3(5.2,8.05,1.6)),-min(min(block(p,vec3(-3.25,.0,-2.05),vec3(5.05,2.53,2.)),block(p,vec3(-3.25,2.73,-2.05),vec3(5.05,5.26,2.))),block(p,vec3(-3.25,5.46,-2.05),vec3(5.05,8.3,2.))));
  /* The hole in the upper floor that the stair comes up through. */
  shell=max(shell,-block(p,vec3(-.15,2.4,-.62),vec3(3.55,2.9,.5)));
  /* The roof is cut on both sides. */
  vec2 q=vec2(abs(p.x-.9),p.y-9.9); shell=max(shell,dot(q,normalize(vec2(.62,1.))) +1.05);
  /* Windows in the wall behind, and a door on the left. */
  float open=9.; for(int i=0;i<3;i++) for(int j=0;j<2;j++){ if(i==1&&j==0) continue; open=min(open,block(p,vec3(-2.5+float(i)*2.6,.85+float(j)*2.73,-2.4),vec3(-1.35+float(i)*2.6,2.15+float(j)*2.73,-1.9))); } open=min(open,block(p,vec3(-3.6,0.,-1.6),vec3(-3.1,2.1,-.6)));
  put(all,max(shell,-open)*.9,CARD);
  { float d=dot(q,normalize(vec2(.62,1.)))+.98; put(all,max(max(abs(d)-.07,block(p,vec3(-3.75,5.,-2.35),vec3(5.55,11.,1.75))),-(p.y-6.4)),INK); }
  /* The stair, with shelves below it. */
  vec3 s=p-vec3(-.25,0.,-.55); put(all,steps(s,15.,r,g,.95,.05),WOOD); put(all,slab(s-vec3(0.,.02,.90),15.,r,g,.05,.22),CARD); put(all,slab(s-vec3(0.,.02,.0),15.,r,g,.05,.22),CARD);
  put(all,rail(s,15.,r,g,.93,7.),LIME);
  put(all,min(rod(s,vec3(.15,3.65,.0),vec3(3.6,3.65,.0),.03),min(rod(s,vec3(.15,2.73,0.),vec3(.15,3.65,0.),.018),rod(s,vec3(1.9,2.73,0.),vec3(1.9,3.65,0.),.018))),LIME);
  for(int i=0;i<3;i++){ float f=float(i); float x=2.05+f*.62; put(all,max(max(block(p,vec3(x,0.,-.5),vec3(x+.58,min(.55+f*.42,1.7)+.35,.32)),-block(p,vec3(x+.03,.03,-.45),vec3(x+.55,min(.55+f*.42,1.7)+.32,.4))),-9.),WOOD); put(all,block(p,vec3(x+.06,.03,-.3),vec3(x+.5,.38+.1*f,.2)),i==1?LIME:GREY); }
  /* A table, a bed, a bath. */
  put(all,min(box(p-vec3(-2.05,.74,-.9),vec3(.62,.025,.45),.01),min(rod(p,vec3(-2.5,0.,-1.2),vec3(-2.5,.74,-1.2),.025),min(rod(p,vec3(-1.6,0.,-1.2),vec3(-1.6,.74,-1.2),.025),min(rod(p,vec3(-2.5,0.,-.6),vec3(-2.5,.74,-.6),.025),rod(p,vec3(-1.6,0.,-.6),vec3(-1.6,.74,-.6),.025))))),WOOD);
  put(all,box(p-vec3(-2.1,2.98,-1.0),vec3(.95,.22,.72),.06),CLOTH); put(all,box(p-vec3(-2.75,3.26,-1.0),vec3(.22,.08,.5),.07),CARD);
  put(all,box(p-vec3(4.2,5.76,-1.1),vec3(.62,.26,.40),.1),CARD);
  put(all,box(p-vec3(-1.9,5.75,-1.3),vec3(.9,.28,.35),.02),WOOD);
  tree(p-vec3(4.55,.0,-1.4),1.5,all);
  /* Who lives there. */
  vec3 a=p-vec3(1.48,7.*r,-.06); person(a,1.66,.32,INK,all); a=p-vec3(-1.0,0.,.35); a.xz*=turn(.2); person(a,1.05,.3,LIME,all); a=p-vec3(4.35,2.73,.3); a.xz*=turn(3.0); person(a,1.74,.1,CLOTH,all); a=p-vec3(-.55,5.46,-.3); a.xz*=turn(1.2); person(a,1.5,.1,INK,all); }
void paint(float id, vec3 p, inout Stuff s){}
`,
};
