import type { Model } from "./kit.ts";

/** Eighteen steps up to the first floor of a school, and beside them the quick way down. */
export const schoolSlide: Model = {
  paper: [0.33, 0.33, 0.31],
  sun: [-0.5, 0.8, 0.55],
  back: 10,
  code: `
/* Where the slide runs: a curve in the plane of x and y, cut into short pieces. */
vec2 run(float t){ float e=smoothstep(0.,1.,t); return vec2(mix(5.62,-1.15,t), mix(2.96,.30,mix(t,e,.75))); }
float slide(vec3 p, out float id){ vec2 best=vec2(9.); float side=p.z; float d=9.; vec2 dir=vec2(1.,0.); vec2 at;
  vec2 a=run(0.); for(int i=1;i<=10;i++){ vec2 b=run(float(i)/10.); vec2 pa=p.xy-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); float l=length(pa-ba*h); if(l<d){ d=l; vec2 u=normalize(ba); at=vec2(dot(pa-ba*h,vec2(u.y,-u.x))*-1.,0.); } a=b; }
  id=LIME; float up=at.x; float along=sqrt(max(d*d-up*up,0.));
  float floor_=length(max(vec3(abs(up)-.035,abs(side)-.44,along),0.)); float wall=length(max(vec3(abs(up-.13)-.17,abs(abs(side)-.44)-.028,along),0.)); return min(floor_,wall)-.012; }
void model(vec3 p, inout vec2 all){
  float r=.16, g=.31;
  put(all,steps(p,18.,r,g,1.7,0.),CARD);
  put(all,rail(p,18.,r,g,1.62,6.),LIME); 
  /* Lower ones for small hands. */
  { vec3 q=p; vec3 a=vec3(g*.5,r+.55,1.62), b=vec3(17.5*g,18.*r+.55,1.62); put(all,rod(q,a,b,.024),LIME); }
  float id; put(all,slide(p-vec3(0.,0.,2.35),id)*.8,LIME);
  put(all,rod(p,vec3(1.6,.0,2.35),vec3(1.6,1.1,2.35),.05),INK); put(all,rod(p,vec3(3.9,0.,2.35),vec3(3.9,2.2,2.35),.05),INK);
  /* The upper floor with its rail, and the wall with round windows. */
  put(all,block(p,vec3(5.58,2.64,-1.35),vec3(9.6,2.88,2.85)),CARD);
  put(all,block(p,vec3(8.9,0.,-1.3),vec3(9.1,2.7,2.8)),CARD);
  float wall=block(p,vec3(-3.2,0.,-1.62),vec3(9.6,5.6,-1.44)); float open=9.; for(int i=0;i<5;i++){ vec2 c=vec2(-1.7+float(i)*2.45,i==1?3.1:i==3?4.55:i==0?2.0:i==2?3.95:4.3); open=min(open,length(p.xy-c)-(i==1?.62:i==3?.42:.5)); } put(all,max(wall,-open),CARD);
  { vec3 q=p; float d=min(rod(q,vec3(6.1,3.78,2.78),vec3(9.5,3.78,2.78),.032),rod(q,vec3(6.1,3.42,2.78),vec3(9.5,3.42,2.78),.024)); for(int i=0;i<4;i++) d=min(d,rod(q,vec3(6.1+float(i)*1.13,2.88,2.78),vec3(6.1+float(i)*1.13,3.78,2.78),.018)); put(all,d,LIME); }
  /* A soft place to land. */
  put(all,box(p-vec3(-1.75,.06,2.35),vec3(.85,.07,.72),.05),GREY);
  /* Coats on their hooks, below the upper floor. */
  for(int i=0;i<7;i++){ vec3 c=p-vec3(6.0+float(i)*.42,1.30,-1.36); float h=hash(vec3(float(i),3.,1.)); put(all,cone(c,vec3(0.,.22,0.),vec3(0.,-.22-.1*h,.02),.05,.13)*.9,h>.72?LIME:h>.35?INK:CLOTH); }
  put(all,block(p,vec3(5.8,1.52,-1.44),vec3(8.8,1.62,-1.38)),WOOD); put(all,block(p,vec3(5.8,.40,-1.42),vec3(8.8,.46,-1.05)),WOOD);
  /* The school. */
  vec3 a=p-vec3(1.10,4.*r,.95); person(a,1.28,.34,INK,all); a=p-vec3(2.05,7.*r,.55); person(a,1.22,.34,CLOTH,all); a=p-vec3(3.6,12.*r,1.0); person(a,1.36,.34,LIME,all);
  a=p-vec3(5.1,2.62,2.35); a.x=-a.x; a.xy*=turn(.10); sitter(a,1.20,CLOTH,all);
  a=p-vec3(1.75,1.10,2.35); a.x=-a.x; a.xy*=turn(-.42); sitter(a,1.26,INK,all);
  a=p-vec3(6.7,2.88,.35); a.xz*=turn(2.9); person(a,1.70,.12,GREY,all);
  a=p-vec3(-2.9,0.,.75); a.xz*=turn(.7); person(a,1.30,.36,LIME,all); }
void paint(float id, vec3 p, inout Stuff s){}
`,
};
