import type { Model } from "./kit.ts";

/** Twenty-one steps in a library. Beside them, every third is a seat: 15 cm to climb, 45 to sit on. */
export const readingStair: Model = {
  paper: [0.36, 0.355, 0.34],
  sun: [-0.42, 0.72, 0.62],
  back: 9,
  code: `
/* Backs of books, in a shelf from a to b. */
void shelf(vec3 p, vec3 a, vec3 b, inout vec2 all){
  float near=block(p,a,b); if(near>.5){ if(near<all.x) all=vec2(near,WOOD); return; }
  vec3 q=p-a, s=b-a; float rows=floor(s.y/.38+.5), h=s.y/rows; float row=clamp(floor(q.y/h),0.,rows-1.); float y=q.y-row*h;
  float frame=max(near,-max(max(abs(y-h*.5)-h*.5+.018,abs(mod(q.x,1.2)-.6)-.582),-(q.z-.03))); put(all,frame,WOOD);
  float col=floor(q.x/.055); float r=hash(vec3(col,row,a.x+3.)); float tall=h*(.55+.32*r); float there=step(.12,hash(vec3(floor(col/5.),row,9.))); 
  float d=max(block(q,vec3(.02,row*h+.02,.04),vec3(s.x-.02,row*h+.02+tall*there,s.z-.03-.05*r)),-(.5-abs(fract(q.x/.055)-.5)-.04)*.055*0.+near); put(all,max(d,near)*.6,21.+floor(r*3.99)); }
void model(vec3 p, inout vec2 all){
  float r=.15, g=.33;
  /* The steps to climb, at the front, then seven rows of seats. */
  put(all,steps(p-vec3(0.,0.,1.05),21.,r,g,1.5,0.),CARD);
  put(all,steps(p-vec3(0.,0.,-3.2),7.,r*3.,g*3.,4.25,0.),CARD);
  /* Cushions of felt, here and there. */
  for(int i=0;i<7;i++){ float k=float(i); for(int j=0;j<3;j++){ float f=float(j); if(hash(vec3(k,f,2.))>.40){ vec3 c=vec3((k+.42)*g*3.,(k+1.)*r*3.,-2.6+f*1.32+.35*hash(vec3(f,k,1.))); put(all,box(p-c-vec3(0.,.03,0.),vec3(.24,.032,.30),.025),hash(vec3(k,f,8.))>.55?LIME:GREY); } } }
  put(all,rail(p,21.,r,g,1.12,7.),LIME); put(all,rail(p-vec3(0.,0.,0.),21.,r,g,2.50,7.),LIME);
  /* The upper floor, and the wall with its books. */
  put(all,block(p,vec3(6.93,2.85,-3.2),vec3(11.,3.15,2.55)),CARD);
  put(all,block(p,vec3(-3.4,0.,-3.75),vec3(11.,6.6,-3.62)),CARD);
  shelf(p,vec3(-2.9,.02,-3.62),vec3(-.5,2.7,-3.24),all);
  shelf(p,vec3(7.4,3.15,-3.62),vec3(10.4,5.6,-3.24),all);
  shelf(p,vec3(7.2,.02,2.18),vec3(10.8,2.7,2.55),all);
  put(all,block(p,vec3(6.95,3.15,2.42),vec3(11.,4.05,2.50)),CARD);
  /* Who is there. */
  vec3 a=p-vec3(1.55,.90,-1.75); a.xz*=turn(3.3); sitter(a,1.66,LIME,all);
  a=p-vec3(3.55,1.80,-.55); a.xz*=turn(2.9); sitter(a,1.72,INK,all);
  a=p-vec3(3.50,1.80,-2.3); a.xz*=turn(3.0); sitter(a,1.32,CLOTH,all);
  a=p-vec3(5.5,2.70,-1.2); a.xz*=turn(3.25); sitter(a,1.70,GREY,all);
  a=p-vec3(4.45,14.*r,1.75); person(a,1.70,.36,INK,all);
  a=p-vec3(-1.6,0.,1.4); a.xz*=turn(.4); person(a,1.62,.3,CLOTH,all);
  a=p-vec3(8.1,3.15,1.3); a.xz*=turn(2.7); person(a,1.75,.1,INK,all); }
void paint(float id, vec3 p, inout Stuff s){ int k=int(id-20.5); s.colour=k==0?vec3(.62,.61,.58):k==1?vec3(.28,.29,.30):k==2?vec3(.50,.47,.41):vec3(.10,.105,.11); }
`,
};
