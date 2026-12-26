import type { Scene } from "./tracer.ts";

const code = `
#define LAMP vec3(0.,9.,0.)
#define LAMP_LIGHT vec3(1.,.70,.40)*1150.
#define SHADE smoothstep(.90,.985,-to.y)
#define AROUND
/* Beams under the ceiling, or silver would have nothing to mirror. */
vec3 around(vec3 to){ float beam=smoothstep(-.2,.3,sin(to.x*7.+to.z*2.)); return (DAY ? vec3(.80,.78,.77)*mix(.34,1.5,beam) : vec3(.02,.016,.014)*mix(.3,1.7,beam)); }
float flat2(float d, float y, float h, float e){ vec2 w=vec2(d+e,abs(y)-h+e); return min(max(w.x,w.y),0.)+length(max(w,0.))-e; }
float cloth(vec3 p){ float lie=(cloud(vec3(p.x*.5,0.,p.z*.6))-.5)*.05+.030*exp(-pow((p.x-2.72+.05*sin(p.z))*7.,2.))+.030*exp(-pow((p.x+2.72+.05*sin(p.z*1.3))*7.,2.))+.026*exp(-pow((p.z+2.55+.04*sin(p.x))*7.,2.)); return (p.y-lie)*.85; }
float plate(vec3 p, float r, float foot){ float a=length(p.xz); float y=p.y-foot-.13*smoothstep(r*.66,r*1.02,a); return flat2(a-r,y,.032,.02)*.85; }
float fork(vec3 p){ vec2 q=p.xz; float lift=.05+.07*smoothstep(.4,1.,abs(q.y+.15)); float w=mix(.055,.115,smoothstep(.1,1.7,q.y)); float d=seg(q,vec2(0.,-.65),vec2(0.,1.62))-w; float head=length(max(abs(q-vec2(0.,-1.12))-vec2(.12,.36),0.))-.07; float tine=9.; for(int i=0;i<3;i++) tine=min(tine,seg(q,vec2(float(i-1)*.105,-1.75),vec2(float(i-1)*.105,-1.02))-.024); head=max(head,-tine); d=melt(d,head,.12); return flat2(d,p.y-lift,.028,.02)*.7; }
float knife(vec3 p){ vec2 q=p.xz; float d=seg(q,vec2(0.,.35),vec2(0.,1.62))-mix(.085,.115,smoothstep(.4,1.6,q.y)); float blade=max(seg(q,vec2(-.02,-1.62),vec2(0.,.3))-.13,q.x-.10); d=melt(d,blade,.06); return flat2(d,p.y-.06,.035,.02)*.7; }
float spoon(vec3 p){ vec2 q=p.xz; float d=seg(q,vec2(0.,-.4),vec2(0.,.95))-mix(.045,.10,smoothstep(.0,1.,q.y)); vec3 b=p-vec3(0.,.11,-.78); float bowl=max(abs(egg(b,vec3(.27,.13,.40)))-.018,b.y-.02); return min(flat2(d,p.y-.075,.028,.02),bowl*.7)*.8; }
float napkin(vec3 p){ float d=9.; for(int i=0;i<3;i++){ vec3 q=p-vec3(.012*float(i),.045+.085*float(i),-.01*float(i)); q.y-=.02*sin(q.z*3.+float(i))+.012*sin(q.x*9.); d=min(d,box(q,vec3(.46-.012*float(i),.036,1.02-.012*float(i)),.034)); } return d*.8; }
float roll(vec3 p){ float d=egg(p-vec3(0.,.34,0.),vec3(.62,.40,.52)); d+=.07*exp(-pow((p.x*.5+p.z)*8.,2.))*smoothstep(.45,.65,p.y)*smoothstep(.55,.2,abs(p.x)); return (d-.03*(cloud(p*3.)-.5)-.008*noise(p*18.))*.75; }
float twig(vec3 p, out float id){ id=8.; vec3 a=vec3(.05,.0,.72), b=vec3(-.05,.06,.0), c=vec3(.10,.03,-.62); float d=min(cone(p,a,b,.032,.026),cone(p,b,c,.026,.012)); d=min(d,cone(p,b,vec3(-.3,.1,-.34),.018,.01)); float l=9.; vec3 q;
  q=p-vec3(.24,.10,-.74); q.xz*=turn(-1.1); l=min(l,leaf(q/.27,.2)*.27); q=p-vec3(-.42,.14,-.52); q.xz*=turn(-2.2); l=min(l,leaf(q/.27,.2)*.27); q=p-vec3(.24,.10,-.18); q.xz*=turn(-.5); l=min(l,leaf(q/.24,.2)*.24); q=p-vec3(-.24,.10,.22); q.xz*=turn(-2.8); l=min(l,leaf(q/.23,.2)*.23);
  if(l<d){ d=l; id=9.; } float s=min(length(p-vec3(-.13,.10,-.10))-.10,min(length(p-vec3(.15,.10,.10))-.105,length(p-vec3(-.02,.10,-.40))-.095)); if(s<d){ d=s; id=3.; } return d; }
/* The places of the table are 5.5 apart. */
vec3 place(vec3 p, out float at){ at=clamp(floor(p.x/5.5+.5),-2.,2.); p.x-=at*5.5; return p; }

vec2 map(vec3 p){
  vec2 all=vec2(cloth(p),1.); if(p.y>1.5) return vec2(p.y-1.3,1.); float at; vec3 s=place(p,at), q;
  q=s-vec3(0.,0.,.15); put(all,plate(q,1.52,.09),2.); put(all,plate(q-vec3(0.,.12,0.),1.06,.07),5.);
  q.xz*=turn(.10+at*.09); put(all,napkin(q-vec3(0.,.235,0.)),4.); float id; float t=twig(q-vec3(.02,.55,.0),id); put(all,t*.8,id);
  q=s-vec3(-1.86,.0,.42); q.xz*=turn(.015); put(all,fork(q),11.); q=s-vec3(1.80,.0,.42); q.xz*=turn(-.02); put(all,knife(q),11.);
  q=s-vec3(2.16,.0,.52); put(all,spoon(q),11.);
  q=s-vec3(-1.86,0.,-2.34); put(all,plate(q,.80,.07),2.); q=(s-vec3(-1.86,.12,-2.34))/.86; q.xz*=turn(.5+at*.8); put(all,roll(q)*.86,6.);
  /* Somebody has poured the water already. */
  q=s-vec3(1.72,0.,-2.02); put(all,max(length(q.xz)-.36,abs(q.y-.34)-.30)*.9,15.);
  q=s-vec3(-.52,0.,-2.35); float r=length(q.xz); put(all,flat2(r-.27,q.y-.07,.07,.02)*.9,13.); put(all,flat2(r-.21,q.y-.16,.03,.02)*.9,14.);
  return all; }
float glass(vec3 p){ if(p.y>2.8) return p.y-2.6; float at; vec3 s=place(p,at); vec3 q=s-vec3(1.72,0.,-2.02); float r=length(q.xz); float w=.40+.03*q.y; float d=max(abs(r-w)-.016,abs(q.y-.62)-.62); d=min(d,max(r-w,abs(q.y-.02)-.02));
  q=s-vec3(.62,0.,-2.5); r=length(q.xz); float cup=max(abs(egg(q-vec3(0,1.95,0),vec3(.60,.86,.60)))-.011,q.y-2.5); float stem=max(r-.05,max(q.y-1.12,-q.y)); float foot=length(max(vec2(r-.56,abs(q.y-.03)-.012),0.))-.008; return min(d,min(cup*.8,min(stem*.8,foot*.8)))*.9; }

void look(float id, vec3 p, inout vec3 n, out Stuff s){
  s.colour=vec3(.5); s.rough=.8; s.shine=1.; s.metal=0.; s.glow=vec3(0); float at; vec3 k=place(p,at);
  if(id<1.5){ float weave=sin(p.x*80.)*sin(p.z*80.); s.colour=vec3(.80,.755,.68)*(.97+.03*weave); s.rough=.95; s.shine=.25; n=normalize(n+.08*vec3(cos(p.x*80.)*.5,0.,cos(p.z*80.)*.5)+.10*vec3(cloud(p*4.)-.5,0.,cloud(p*4.+5.)-.5)); }
  else if(id<2.5||id>4.5&&id<5.5){ float c=cloud(p*3.+at); s.colour=mix(vec3(.60,.595,.565),vec3(.70,.675,.62),c); if(id>4.5) s.colour=mix(vec3(.17,.20,.27),vec3(.27,.30,.36),smoothstep(.3,.7,cloud(p*2.2+at*3.))); s.colour*=mix(1.,.6,step(.978,fract(noise(p*21.)))); s.rough=.2; }
  else if(id<3.5){ float b=smoothstep(.35,.62,cloud(p*4.5)); s.colour=mix(vec3(.028,.024,.062),vec3(.20,.225,.36),b*.6); s.rough=mix(.28,.7,b); }
  else if(id<4.5){ float weave=sin(k.x*120.)*sin(k.z*120.); vec3 f=k-vec3(0.,0.,.15); f.xz*=turn(.10+at*.09); float line=step(abs(abs(f.x)-.35),.022)+step(abs(abs(f.x)-.28),.008); s.colour=mix(vec3(.55,.46,.33),vec3(.10,.115,.21),min(line,1.))*(.94+.06*weave)*(.9+.2*cloud(p*2.)); s.rough=.95; s.shine=.2; n=normalize(n+.08*vec3(cloud(p*7.)-.5,0.,cloud(p*7.+5.)-.5)); }
  else if(id<6.5){ float c=cloud(p*3.2); s.colour=mix(vec3(.32,.14,.045),vec3(.56,.32,.12),smoothstep(.3,.7,c)); float f=smoothstep(.45,.75,cloud(p*8.+3.))*max(n.y,0.); s.colour=mix(s.colour,vec3(.82,.76,.66),f*.5); s.shine=.6; }
  else if(id<8.5){ s.colour=vec3(.115,.075,.05); }
  else if(id<9.5){ s.colour=mix(vec3(.085,.135,.035),vec3(.24,.20,.05),smoothstep(.45,.7,cloud(p*3.+2.))); s.rough=.42; }
  else if(id<11.5){ s.colour=vec3(.80,.72,.58); s.metal=1.; s.rough=.26; }
  else if(id<13.5){ s.colour=vec3(.30,.16,.08); s.rough=.5; }
  else if(id<14.5){ float c=noise(p*60.); s.colour=vec3(.82,.81,.79)*(.8+.2*c); s.rough=.6; n=normalize(n+.5*vec3(c-.5,0.,noise(p*60.+3.)-.5)); }
  else { s.colour=vec3(.52,.55,.54); s.rough=.05; } }
void eye(vec2 uv, out vec3 from, out vec3 to){ from=vec3(0.,24.,6.2); vec3 f=normalize(vec3(0.,0.,-.25)-from), r=vec3(1.,0.,0.), u=cross(r,f); to=f+uv.x*.142*r+uv.y*.142*u; }
`;

/** The same table from above, laid for the evening. */
export const laid: Scene = {
  width: 2400,
  height: 1200,
  code,
  exposure: { dark: 1.1, light: 0.92 },
};
