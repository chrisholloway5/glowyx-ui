import type { Model } from "./kit.ts";

/** Thirty-one steps of granite into a harbour. Nineteen are the old ones, twelve are new and still pale. */
export const harbourSteps: Model = {
  paper: [0.27, 0.285, 0.295],
  sun: [-0.7, 0.62, 0.5],
  back: 12,
  code: `
/* Which stones are new. */
float isNew(float k){ return k<5.||(k>10.5&&k<14.5)||(k>18.5&&k<20.5)||k>29.5?1.:0.; }
float blocks(vec2 u, vec2 size, out float which){ float row=floor(u.y/size.y); vec2 f=vec2(u.x/size.x+.5*mod(row,2.)+.3*hash(vec3(row,2.,2.)),u.y/size.y); which=hash(vec3(floor(f.x),row,4.)); vec2 e=min(fract(f),1.-fract(f))*size; return smoothstep(0.,.03,min(e.x,e.y)); }
void model(vec3 p, inout vec2 all){
  float r=.165, g=.30, n=31.; float w=2.6;
  /* The steps run along the wall, from the quay on the right down into the water. */
  vec3 s=p-vec3(-4.65,-.62,0.); float d=steps(s,n,r,g,w,0.); float k=clamp(floor(s.x/g),0.,n-1.);
  if(d<.2){ d+=.006*(noise(p*9.)-.5)-.0; float j=abs(fract((s.z+.8*hash(vec3(k,1.,1.)))/1.3)-.5)*1.3; d+=.012*(1.-smoothstep(0.,.02,.65-j)); }
  put(all,d*.85,isNew(k)>.5&&s.y>k*r-.01?21.:22.);
  /* The quay behind and beyond them. */
  float quay=min(block(p,vec3(-9.5,-1.,-6.),vec3(9.5,4.5,0.)),block(p,vec3(4.65,-1.,-.5),vec3(9.5,4.5,w)));
  if(quay<.3){ float q; float j=min(blocks(p.xy,vec2(1.15,.5),q),1.); float jz=blocks(p.zy,vec2(1.15,.5),q); float top=step(4.42,p.y); quay+=.022*(1.-(abs(p.x-4.65)<.05?jz:j))*(1.-top)+.008*(noise(p*7.)-.5); }
  put(all,quay*.85,23.);
  put(all,min(block(p,vec3(-9.55,4.42,-.42),vec3(9.55,4.62,.05)),block(p,vec3(4.6,4.42,-.42),vec3(9.55,4.62,w+.05))),22.);
  /* The water. */
  float sea=p.y-.42; if(sea<.2) sea+=.012*(cloud(vec3(p.x*1.3,1.,p.z*2.2))-.5)+.004*noise(p*vec3(7.,1.,12.)); put(all,max(sea*.9,max(abs(p.x)-9.5,max(p.z-6.4,-p.z-.5))),20.);
  /* A rail on the wall, bollards, a ring, a boat. */
  { vec3 q=p-vec3(-4.65,-.62,0.); vec3 a=vec3(g*3.5,r*4.+.92,.10), b=vec3((n-.5)*g,n*r+.92,.10); put(all,rod(q,a,b,.035),LIME); float c=clamp(floor(q.x/g/6.+.5)*6.,4.,n-1.); vec3 f=vec3((c+.5)*g,(c+1.)*r+.92,0.); put(all,rod(q,f,f+vec3(0.,0.,.10),.02),LIME); vec3 e=vec3((n-.5)*g,n*r+.92,.10); put(all,rod(q,e,e+vec3(.0,-.92,0.),.028),LIME); }
  for(int i=0;i<4;i++){ vec3 c=p-vec3(-7.6+float(i)*4.7,4.62,-1.0); put(all,min(max(length(c.xz)-.15,abs(c.y-.22)-.22),max(length(c.xz)-.22,abs(c.y-.46)-.05)),INK); }
  { vec3 c=p-vec3(-6.7,.52,2.7); c.xz*=turn(.22); vec3 e=c; float L=1.55; float half_=.52*sqrt(max(1.-pow(abs(e.x)/L,2.4),0.)); float hull=max(max(abs(e.z)-half_*(.72+.5*clamp(e.y,0.,.5)),abs(e.y-.13-.05*e.x*e.x)-.26),abs(e.x)-L); float in_=max(max(abs(e.z)-half_*(.72+.5*clamp(e.y,0.,.5))+.05,-(e.y-.02)),abs(e.x)-L+.08); put(all,max(hull,-in_)*.7,WOOD); put(all,box(c-vec3(-.3,.26,0.),vec3(.10,.02,.44),.005),WOOD); put(all,box(c-vec3(.55,.26,0.),vec3(.10,.02,.40),.005),WOOD); }
  /* Who is there. */
  vec3 a=p-vec3(-4.65+17.5*g,-.62+18.*r,1.2); a.x=-a.x; person(a,1.7,.34,LIME,all);
  a=p-vec3(-4.65+9.9*g,-.62+9.*r,1.9); a.xz*=turn(2.0); sitter(a,1.68,INK,all); a=p-vec3(-4.65+9.9*g,-.62+9.*r,1.25); a.xz*=turn(2.2); sitter(a,1.30,CLOTH,all);
  a=p-vec3(6.4,4.62,1.4); a.xz*=turn(3.0); person(a,1.75,.1,INK,all); a=p-vec3(-3.0,4.62,-1.5); person(a,1.66,.34,CLOTH,all); }
void paint(float id, vec3 p, inout Stuff s){
  if(id<20.5){ s.colour=vec3(.045,.075,.085); s.rough=.07; s.shine=1.2; return; }
  float grain=.86+.28*noise(p*34.); 
  if(id<21.5) s.colour=vec3(.74,.73,.70)*grain;
  else if(id<22.5) s.colour=vec3(.30,.305,.30)*grain*(.85+.3*cloud(p*1.4));
  else { float w; blocks(p.xy,vec2(1.15,.5),w); s.colour=vec3(.235,.24,.24)*grain*(.75+.5*w); }
  /* What the tide leaves. */
  float wet=smoothstep(1.55,1.15,p.y+.25*cloud(p*2.)); s.colour=mix(s.colour,s.colour*vec3(.50,.58,.42),wet); s.rough=mix(.9,.5,wet); }
`,
};
