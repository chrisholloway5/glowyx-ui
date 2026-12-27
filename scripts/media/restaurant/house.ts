import type { Scene } from "./tracer.ts";

const code = `
#define OUTSIDE
#define LAMP vec3(-.05,3.72,1.0)
#define LAMP_SIZE .10
#define LAMP_LIGHT vec3(1.,.66,.33)*46.
#define SUN normalize(vec3(-.62,.62,.62))
#define SUN_LIGHT vec3(1.,.86,.66)*2.5
#define WINDOW 1
float window(vec3 p, vec3 to){ return 1.; }
#define AROUND
vec3 around(vec3 to){ float y=max(to.y,0.); if(DAY) return mix(vec3(.86,.88,.88),vec3(.30,.47,.74),pow(y,.55))*.95;
  vec3 c=mix(vec3(.118,.108,.135),vec3(.012,.019,.052),pow(y,.42)); return c*.62; }

/* Stones in rows, of different lengths. */
float stones(vec2 p, out float which){ float row=floor(p.y/.34); float off=hash(vec3(row,3.,1.))*3.; float x=p.x/(.62+.28*hash(vec3(row,1.,7.)))+off; float col=floor(x); which=hash(vec3(col,row,5.)); vec2 f=vec2(fract(x),fract(p.y/.34)); vec2 e=min(f,1.-f)*vec2(.72,.34); return smoothstep(.0,.045,min(e.x,e.y)); }
const vec3 GROUND[3]=vec3[3](vec3(-3.7,1.72,0.),vec3(3.6,1.72,0.),vec3(6.9,1.72,0.));
const vec3 ABOVE[4]=vec3[4](vec3(-3.7,4.42,0.),vec3(-.05,4.62,0.),vec3(3.6,4.42,0.),vec3(6.9,4.42,0.));
float hole(vec3 p, vec3 c, vec2 b){ vec2 q=abs(p.xy-c.xy)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
/* Bars of a window, and its frame. */
float bars(vec3 p, vec3 c, vec2 b, vec2 n){ vec2 q=(p.xy-c.xy+b)/(2.*b); if(any(lessThan(q,vec2(-.1)))||any(greaterThan(q,vec2(1.1)))) return length(vec3(max(abs(p.xy-c.xy)-b,0.),p.z+.28))+.02; vec2 w=2.*b/n; vec2 f=abs(fract(q*n+.5)-.5)*w; float d=min(f.x,f.y)-.026; float edge=min(b.x-abs(p.x-c.x),b.y-abs(p.y-c.y))-.075; d=min(d,edge); vec2 k=vec2(d,abs(p.z+.28)-.035); return max(length(max(k,0.))+min(max(k.x,k.y),0.),max(abs(p.x-c.x)-b.x,abs(p.y-c.y)-b.y)); }

vec2 map(vec3 p){
  vec2 all=vec2(9.,0.);
  float road=p.y-.035*smoothstep(1.4,2.4,p.z)*cloud(p*vec3(1.,0.,1.)); if(p.y<.4){ vec2 g=p.xz*1.9+.25*vec2(noise(p*2.),noise(p*2.+9.)); g.x+=.5*mod(floor(g.y),2.); vec2 f=abs(fract(g)-.5); float s=max(f.x,f.y); road-=.055*smoothstep(.5,.36,s); } put(all,road*.8,1.);
  /* The step in front of the door. */
  put(all,box(p-vec3(-.05,.10,.55),vec3(.95,.12,.42),.03),2.);
  float wall=9.; float which; if(p.z<1.2&&p.z>-1.){ wall=box(p-vec3(0.,2.8,-3.),vec3(8.6,2.95,3.),.02); if(wall<.25){ float s=stones(p.xy,which); wall-=.035*s+.02*(which-.5)*s+.012*(cloud(p*6.)-.5); }
    float open=9.; for(int i=0;i<3;i++) open=min(open,hole(p,GROUND[i],vec2(.92,.88))); for(int i=0;i<4;i++) open=min(open,hole(p,ABOVE[i],vec2(.62,.62))); open=min(open,hole(p,vec3(-.05,1.38,0.),vec2(.68,1.30))); open=max(open,-p.z-.5); wall=max(wall,-open); } else wall=box(p-vec3(0.,2.8,-3.),vec3(8.6,2.95,3.),.02)-.05;
  put(all,wall*.75,3.);
  /* What is behind the panes. */
  put(all,max(abs(p.z+.36)-.02,max(abs(p.x)-8.4,abs(p.y-2.8)-2.7)),4.);
  if(p.z>-.9&&p.z<.6&&p.y<6.){ float w=9.; for(int i=0;i<3;i++) w=min(w,bars(p,GROUND[i],vec2(.92,.88),vec2(4.,4.))); for(int i=0;i<4;i++) w=min(w,bars(p,ABOVE[i],vec2(.62,.62),vec2(2.,3.))); put(all,w*.8,5.);
    float sill=9.; for(int i=0;i<3;i++) sill=min(sill,box(p-GROUND[i]-vec3(0.,-.95,.06),vec3(1.06,.06,.16),.02)); for(int i=0;i<4;i++) sill=min(sill,box(p-ABOVE[i]-vec3(0.,-.68,.05),vec3(.74,.05,.14),.02)); sill=min(sill,box(p-vec3(-.05,2.86,.02),vec3(.98,.16,.10),.03)); for(int i=0;i<3;i++) sill=min(sill,box(p-GROUND[i]-vec3(0.,1.02,.0),vec3(1.14,.13,.08),.03)); put(all,sill,2.);
    vec3 d=p-vec3(-.05,1.38,-.22); float door=box(d,vec3(.68,1.30,.05),.01); door=max(door,-(abs(abs(d.x)-.225)-.008-(d.z<.02?9.:0.))); vec3 l=d-vec3(0.,.86,.05); float eye=length(max(abs(l.xy)-vec2(.40,.24),0.)); put(all,door,l.z>-.02&&eye<.001?6.:7.); put(all,ball(d-vec3(.5,-.05,.12),.055),8.); }
  /* The lamp on its arm, and a sign. */
  vec3 q=p-vec3(-.05,3.95,1.0); float s=length(q.xz); float hood=max(abs(length(vec2(s,(q.y+.22)*1.0))-.34)-.012,-(q.y+.20)); put(all,hood*.8,9.); put(all,rod(p,vec3(-.05,4.24,.0),vec3(-.05,4.24,1.0),.028),9.); put(all,rod(p,vec3(-.05,4.24,1.0),vec3(-.05,4.05,1.0),.024),9.);
  vec3 m=p-vec3(1.70,0.,.0); m.xz*=turn(-.95); m.x+=1.62; put(all,rod(m,vec3(1.62,3.62,.0),vec3(1.62,3.62,1.35),.026),9.); q=m-vec3(1.62,3.02,.78); put(all,box(q,vec3(.035,.46,.46),.02),7.); put(all,max(abs(length(q.yz)-.25)-.02,abs(q.x)-.05),8.); put(all,min(rod(m,vec3(1.62,3.62,.45),vec3(1.62,3.45,.45),.010),rod(m,vec3(1.62,3.62,1.1),vec3(1.62,3.45,1.1),.010)),9.);
  /* The roof: slates in rows. */
  q=p-vec3(0.,5.72,.38); float a=.74; vec2 u=vec2(-q.z*cos(a)+q.y*sin(a), q.y*cos(a)+q.z*sin(a)); if(u.y<.6){ float row=floor(u.x/.36); float lift=.05*(1.-fract(u.x/.36)); float gap=abs(fract(p.x/.46+.5*mod(row,2.))-.5); float r=box(vec3(p.x,u.y,u.x-3.),vec3(8.95,.05,3.05),.01)-lift*smoothstep(.0,.03,.5-gap)-.012*hash(vec3(floor(p.x/.46+.5*mod(row,2.)),row,2.)); put(all,r*.72,10.); } else put(all,box(vec3(p.x,u.y,u.x-3.),vec3(8.95,.1,3.05),.0)-.1,10.);
  float ch=box(p-vec3(5.4,8.3,-2.4),vec3(.62,1.7,.5),.02); put(all,ch,3.); put(all,box(p-vec3(5.4,9.95,-2.4),vec3(.72,.10,.60),.02),2.); put(all,max(abs(length(p.xz-vec2(5.15,-2.4))-.17)-.03,abs(p.y-10.25)-.28),11.); put(all,max(abs(length(p.xz-vec2(5.7,-2.4))-.17)-.03,abs(p.y-10.2)-.24),11.);
  /* Two tubs with a bush, and the hedge. */
  for(int i=0;i<2;i++){ vec3 c=p-vec3(i==0?-1.35:1.28,0.,.62); float r=length(c.xz); put(all,max(r-.27-.08*c.y,abs(c.y-.26)-.26)*.9,11.); float b=length(c-vec3(0.,.98,0.))-.50; if(b<.2) b+=-.16*(noise(c*9.)-.3)-.07*(noise(c*22.)-.5); put(all,b*.55,12.); }
  vec3 h=p-vec3(-11.2,0.,-1.4); float b=length((h-vec3(0.,1.0,0.))/vec3(2.3,2.2,2.))*2.-2.; if(b<.4) b+=-.5*(cloud(h*2.2)-.4)-.12*(noise(h*11.)-.5); put(all,b*.5,12.);
  h=p-vec3(11.3,0.,-1.8); b=length((h-vec3(0.,1.2,0.))/vec3(2.4,2.7,2.))*2.-2.; if(b<.4) b+=-.5*(cloud(h*2.1)-.4)-.12*(noise(h*11.)-.5); put(all,b*.5,12.);
  return all; }
float glass(vec3 p){ return 99.; }

/* A room behind a window: a lamp over a table, somebody's coat, a curtain. */
vec3 room(vec3 p){ int n=-1; vec3 c; vec2 b; for(int i=0;i<3;i++) if(hole(p,GROUND[i],vec2(.92,.88))<.02){ n=i; c=GROUND[i]; b=vec2(.92,.88); } for(int i=0;i<4;i++) if(hole(p,ABOVE[i],vec2(.62,.62))<.02){ n=i+3; c=ABOVE[i]; b=vec2(.62); }
  if(n<0) return vec3(0); vec2 q=(p.xy-c.xy)/b; float glow=exp(-dot(q-vec2(.1,.35),q-vec2(.1,.35))*.9); float lampy=smoothstep(.16,.10,length((q-vec2(.1,.50))*vec2(1.,1.5))); float curtain=smoothstep(.60,.72,abs(q.x)+.05*sin(q.y*5.)); float table=smoothstep(-.50,-.56,q.y); float backs=smoothstep(.03,.0,abs(abs(q.x-.1)-.38)-.12)*smoothstep(-.10,-.16,q.y);
  vec3 lit=vec3(1.,.60,.27)*(.35+1.5*glow)+vec3(1.,.85,.6)*3.*lampy; lit=mix(lit,vec3(.55,.20,.07)*(.5+glow),curtain*(.8+.2*sin(q.x*60.))); lit=mix(lit,vec3(.35,.16,.06),max(table,backs)*.75); if(n==3||n==6) return lit*.02; if(n==4) lit*=.55; return lit; }

void look(float id, vec3 p, inout vec3 n, out Stuff s){
  s.colour=vec3(.5); s.rough=.85; s.shine=.6; s.metal=0.; s.glow=vec3(0);
  if(id<1.5){ s.colour=vec3(.30,.275,.25)*(.6+.8*noise(floor(p*vec3(1.9,0.,1.9))))*(.8+.4*cloud(p*5.)); s.rough=DAY?.8:.38; s.shine=DAY?.4:1.5; }
  else if(id<2.5){ s.colour=vec3(.56,.51,.43)*(.8+.4*cloud(p*4.)); }
  else if(id<3.5){ float w; float j=stones(p.xy,w); vec3 c=mix(vec3(.33,.27,.20),vec3(.52,.44,.33),fract(w*13.)); c=mix(c,vec3(.33,.33,.32),step(.72,fract(w*7.))); s.colour=mix(vec3(.40,.36,.30),c,j)*(.60+.80*cloud(p*3.5)); s.colour*=mix(.72,1.,smoothstep(0.,1.4,p.y+.5*cloud(p*2.))); }
  else if(id<4.5){ s.colour=vec3(.03,.032,.036); s.rough=.06; s.shine=1.2; vec3 r=room(p); s.glow=DAY?r*.08:r*.34; n=normalize(n+.012*vec3(noise(p*2.)-.5,noise(p*2.+3.)-.5,0.)); }
  else if(id<5.5){ s.colour=vec3(.66,.63,.55); s.rough=.5; }
  else if(id<6.5){ s.colour=vec3(.04); s.rough=.06; s.glow=vec3(1.,.60,.27)*(DAY?.06:.30); }
  else if(id<7.5){ s.colour=vec3(.055,.075,.125)*(.85+.3*cloud(p*6.)); s.rough=.35; s.shine=1.; }
  else if(id<8.5){ s.colour=vec3(.80,.56,.25); s.metal=1.; s.rough=.3; }
  else if(id<9.5){ s.colour=vec3(.03); s.rough=.4; }
  else if(id<10.5){ vec3 q=p-vec3(0.,5.72,.38); float u=-q.z*cos(.74)+q.y*sin(.74); float row=floor(u/.36); float h=hash(vec3(floor(p.x/.46+.5*mod(row,2.)),row,2.)); s.colour=mix(vec3(.12,.125,.14),vec3(.20,.195,.20),h)*(.75+.5*cloud(p*3.)); s.colour=mix(s.colour,vec3(.23,.22,.10),smoothstep(.62,.75,cloud(p*1.3+5.))*.6); s.rough=.6; }
  else if(id<11.5){ s.colour=vec3(.42,.19,.10)*(.8+.4*cloud(p*5.)); }
  else { s.colour=mix(vec3(.05,.085,.03),vec3(.11,.15,.045),noise(p*12.)); s.rough=.6; s.shine=.5; if(noise(p*16.+3.)>.86) s.colour=vec3(.06,.065,.16); } }
void eye(vec2 uv, out vec3 from, out vec3 to){ from=vec3(0.,1.9,21.); to=vec3(uv.x*.235,uv.y*.235+.115,-1.); }
`;

/** The house in its lane, with its own lamp over the door. */
export const house: Scene = {
  width: 2000,
  height: 1250,
  code,
  exposure: { dark: 2.6, light: 0.9 },
};
