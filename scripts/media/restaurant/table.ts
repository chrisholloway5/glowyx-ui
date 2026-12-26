import { dice, round } from "./things.ts";
import type { Scene } from "./tracer.ts";

/** Sloes heaped in a bowl: where each lies, and how big it is. None goes through the bowl or another one. */
function heap(count: number, high: number): string[] {
  const next = dice("sloes");
  const lying: [number, number, number, number][] = [];
  for (let tries = 0; lying.length < count && tries < 40_000; tries++) {
    const size = 0.115 + next() * 0.035;
    const [turn, far] = [next() * 6.283, Math.sqrt(next())];
    const y = 0.5 + high * (1 - far ** 2) - next() * 0.2;
    // The inside of the bowl is a part of a ball, too.
    const room = Math.sqrt(Math.max(1.17 ** 2 - (1.27 - Math.min(y, 0.72)) ** 2, 0)) - size - 0.02;
    const [x, z] = [Math.cos(turn) * far * room, Math.sin(turn) * far * room];
    if (lying.every(([a, b, c, r]) => Math.hypot(a - x, b - y, c - z) > (r + size) * 0.9))
      lying.push([x, y, z, size]);
  }
  return lying.map((each) => `vec4(${each.map((value) => round(value, 3).toFixed(3)).join(",")})`);
}

const sloes = heap(70, 0.36);
/** Some have rolled away over the cloth. */
const loose = [
  "vec4(1.42,.128,1.62,.128)",
  "vec4(1.74,.12,1.38,.12)",
  "vec4(-.62,.125,1.9,.125)",
  "vec4(2.02,.115,1.86,.115)",
];

const code = `
const vec4 SLOES[${sloes.length}]=vec4[${sloes.length}](${sloes.join(",")});
const vec4 LOOSE[${loose.length}]=vec4[${loose.length}](${loose.join(",")});
#define BOWL vec3(.15,0.,.35)

float cloth(vec3 p){
  /* The cloth hangs over the front edge in folds, and lies a little uneven on the board. */
  float hang=smoothstep(.05,-1.6,p.y);
  float fold=(sin(p.x*2.1+sin(p.x*.7)*1.4)*.16+sin(p.x*4.7+1.)*.05)*hang;
  float lie=(cloud(vec3(p.x*.55,0.,p.z*.8))-.5)*.05+.03*exp(-pow((p.x+p.z*.35-3.1)*5.,2.))+.026*exp(-pow((p.x-p.z*.22+3.35)*5.5,2.));
  return box(p-vec3(0.,-2.1-0.02+lie,-.35+fold*.5),vec3(16.,2.1,3.5+fold*.5),.14)*.82; }

float bowl(vec3 p){ p-=BOWL; float r=length(p.xz);
  float outside=length(vec2(r,p.y-1.24))-1.24, inside=length(vec2(r,p.y-1.27))-1.17;
  float d=max(max(outside,-inside),p.y-.72); d=melt(d,disc(p-vec3(0,.05,0),.46,.06,.02),.08); return d*.9; }
float quince(vec3 p){ p.y-=.5; float r=length(p.xz), a=atan(p.z,p.x); float body=egg(p,vec3(.56,.5,.56)); body=melt(body,ball(p-vec3(.03,.42,0.),.22),.34);
  body+=.022*cos(a*5.+.6)*smoothstep(.0,.5,r)+.018*(noise(p*3.4)-.5); body=cut(body,-ball(p-vec3(.04,.74,0.),.13),.1); return body*.8; }
float loaf(vec3 p){ /* cut open at the right end */
  p.y-=.52; vec3 q=p; q.x*=.92; float d=egg(q,vec3(1.62,.66,.84)); d=cut(d,-(p.y+.5),.12);
  float slash=0.; for(int i=-1;i<3;i++){ float x=p.x+.42-float(i)*.62+p.z*.55; slash+=exp(-pow(x*7.5,2.))*smoothstep(.12,.5,p.y)*smoothstep(.8,.2,abs(p.z)); }
  d+=slash*.085-.05*(cloud(p*2.4)-.5)-.012*noise(p*17.); return cut(d,p.x-1.02,.03)*.72; }
float slice(vec3 p){ p.xy*=turn(.05); vec3 q=p; float d=egg(vec3(q.x,q.y*.001,q.z*1.02),vec3(.72,1.,.8)); d=length(p.xz*vec2(1.12,1.))-.76+.05*sin(atan(p.z,p.x)*3.+1.); vec2 w=vec2(d,abs(p.y-.12)-.085); return (min(max(w.x,w.y),0.)+length(max(w,0.))-.03-.01*noise(p*14.))*.85; }
float bottle(vec3 p){ float r=length(p.xz), y=p.y; float w=mix(.52,.17,smoothstep(1.95,2.65,y)); w+=.035*smoothstep(.05,.0,abs(y-3.18)-.07); vec2 d=vec2(r-w,abs(y-1.66)-1.66); return (min(max(d.x,d.y),0.)+length(max(d+.05,0.))-.05)*.75; }
float knife(vec3 p){ float blade=max(box(p-vec3(.95,.0,0.),vec3(.95,.13*1.,.012),.004), dot(p-vec3(1.9,.13,0.),normalize(vec3(.35,1.,0.)))); return min(blade*.8,rod(p,vec3(-.95,0.,0.),vec3(-.05,.0,0.),.085)); }
float spray(vec3 p, out float id){ /* a twig of blackthorn */
  id=8.; vec3 a=vec3(-1.15,.1,0.), b=vec3(-.2,.2,.1), c=vec3(.75,.13,-.08); float d=min(cone(p,a,b,.05,.04),cone(p,b,c,.04,.022)); d=min(d,cone(p,b,vec3(.12,.34,.5),.03,.014)); d=min(d,cone(p,vec3(-.6,.15,.05),vec3(-.42,.36,-.32),.026,.01));
  vec3 q; float l=9.;
  q=p-vec3(.95,.22,-.25); q.xz*=turn(.6); l=min(l,leaf(q/.42,.18)*.42);
  q=p-vec3(.98,.2,.25); q.xz*=turn(-.55); q.xy*=turn(.12); l=min(l,leaf(q/.45,.2)*.45);
  q=p-vec3(.28,.4,.82); q.xz*=turn(-1.2); q.xy*=turn(-.15); l=min(l,leaf(q/.36,.22)*.36);
  q=p-vec3(-.3,.42,-.55); q.xz*=turn(1.1); l=min(l,leaf(q/.36,.2)*.36);
  q=p-vec3(-.02,.36,.5); q.xz*=turn(-2.3); q.xy*=turn(-.2); l=min(l,leaf(q/.32,.2)*.32);
  if(l<d){ d=l; id=9.; } return d; }
float stand(vec3 p){ float r=length(p.xz), y=p.y; float w=.12+.05*sin(y*7.)*smoothstep(1.9,1.2,y)*smoothstep(.1,.5,y)+.46*exp(-y*7.)+.2*exp(-pow((y-1.86)*9.,2.)); vec2 d=vec2(r-w,abs(y-.96)-.96); return (min(max(d.x,d.y),0.)+length(max(d,0.))-.012)*.6; }
float plates(vec3 p){ float d=9.; for(int i=0;i<6;i++){ vec3 q=p-vec3(.02*sin(float(i)*4.),.09+float(i)*.105,.02*cos(float(i)*3.)); float r=length(q.xz); float y=q.y-.16*smoothstep(.7,1.22,r); vec2 w=vec2(r-1.2,abs(y)-.028); d=min(d,(min(max(w.x,w.y),0.)+length(max(w,0.))-.012)*.8); } return d; }

vec2 map(vec3 p){
  vec2 all=vec2(p.z+5.2,0.);
  put(all,cloth(p),1.);
  vec3 q=p-BOWL; float near=length(q-vec3(0,.6,0))-1.5;
  if(near<.2){ put(all,bowl(p),2.); float s=9.; for(int i=0;i<${sloes.length};i++) s=min(s,length(q-SLOES[i].xyz)-SLOES[i].w); put(all,s,3.); } else put(all,near,2.);
  for(int i=0;i<${loose.length};i++) put(all,length(p-LOOSE[i].xyz)-LOOSE[i].w,3.);
  q=p-vec3(1.98,0.,.1); q.xz*=turn(.5); put(all,quince(q),4.);
  q=p-vec3(3.08,.53,.42); q.xz*=turn(-.35); q.xy*=turn(1.25); q.y+=.5; put(all,quince(q),4.);
  q=p-vec3(-2.75,.17,.15); near=length(q-vec3(0,.4,0))-2.1;
  if(near<.2){ q.xz*=turn(-.22); put(all,loaf(q),5.); } else put(all,near,5.);
  q=p-vec3(-2.6,.075,.45); q.xz*=turn(-.16); put(all,box(q,vec3(2.15,.075,1.12),.05),6.);
  q=p-vec3(-1.02,.15,.75); near=length(q)-1.; if(near<.2){ q.xz*=turn(.5); put(all,slice(q),10.); } else put(all,near,10.);
  q=p-vec3(-1.9,.19,1.42); near=length(q)-2.1; if(near<.2){ q.xz*=turn(-.12); vec3 k=q.xzy; put(all,knife(k),k.x>-.02?11.:12.); } else put(all,near,12.);
  put(all,bottle(p-vec3(-5.55,0.,-.35)),7.);
  q=p-vec3(1.95,0.,2.15); near=length(q)-1.6; if(near<.2){ q.xz*=turn(.3); float id; float s=spray(q/.82,id)*.82; put(all,s*.8,id); } else put(all,near,8.);
  put(all,stand(p-vec3(-7.05,0.,.5)),13.); put(all,rod(p,vec3(-7.05,1.95,.5),vec3(-7.05,2.75,.5),.13),14.);
  put(all,plates(p-vec3(7.35,0.,.2)),2.);
  /* The wine in the glass. */
  q=p-vec3(4.72,0.,-.1); float r=length(q.xz); put(all,max(egg(q-vec3(0,1.95,0),vec3(.555,.80,.555)),q.y-1.72)*.9,15.);
  return all; }

float glass(vec3 p){ vec3 q=p-vec3(4.72,0.,-.1); float r=length(q.xz), y=q.y; if(length(q-vec3(0,1.4,0))>2.) return length(q-vec3(0,1.4,0))-1.8;
  float cup=max(abs(egg(q-vec3(0,1.95,0),vec3(.60,.86,.60)))-.011,y-2.5);
  float stem=max(r-(.045+.10*exp(-(y-.02)*9.)+.12*smoothstep(.92,1.14,y)),max(y-1.12,-y));
  float foot=(length(max(vec2(r-.56,abs(y-.03+.02*r)-.014),0.)))-.008; return min(cup*.8,min(stem*.7,foot*.8)); }

void look(float id, vec3 p, inout vec3 n, out Stuff s){
  s.colour=vec3(.5); s.rough=.8; s.shine=1.; s.metal=0.; s.glow=vec3(0);
  if(id<.5){ float c=cloud(p*vec3(.7,.7,.7)), f=cloud(p*5.); s.colour=vec3(.66,.575,.48)*(.86+.28*c)*(.96+.08*f); s.rough=.95; s.shine=.4; n=normalize(n+.10*vec3(cloud(p*3.)-.5,cloud(p*3.+9.)-.5,0.)); }
  else if(id<1.5){ vec2 w=p.y>-.03?p.xz:p.xy; float weave=sin(w.x*95.)*sin(w.y*95.); s.colour=vec3(.80,.755,.68)*(.97+.03*weave); s.rough=.95; s.shine=.25; n=normalize(n+.09*vec3(cos(w.x*95.)*.5,0.,cos(w.y*95.)*.5)+.08*vec3(cloud(p*4.)-.5,0.,cloud(p*4.+5.)-.5)); }
  else if(id<2.5){ float c=cloud(p*3.); s.colour=mix(vec3(.60,.60,.57),vec3(.70,.67,.60),c); s.colour*=mix(1.,.55,step(.975,fract(noise(p*23.)))); s.rough=.22; }
  else if(id<3.5){ float b=smoothstep(.35,.62,cloud(p*4.5))*smoothstep(-.9,.6,n.y+.5*n.z); s.colour=mix(vec3(.028,.024,.062),vec3(.20,.225,.36),b*.62); s.rough=mix(.28,.7,b); s.shine=.9; }
  else if(id<4.5){ float c=cloud(p*2.6), f=smoothstep(.56,.7,cloud(p*9.)); s.colour=mix(vec3(.66,.43,.05),vec3(.50,.43,.085),smoothstep(.4,.65,c)); s.colour=mix(s.colour,vec3(.42,.24,.05),f*.45); s.rough=.55; s.shine=.8; }
  else if(id<5.5){ vec3 q=p-vec3(-2.75,.17,.15); q.xz*=turn(-.22); if(q.x>1.0){ float c=cloud(q*vec3(3.,7.,7.)); float h=smoothstep(.55,.66,noise(q*vec3(5.,13.,13.))); float edge=smoothstep(.05,.0,-egg((q-vec3(0,.52,0))*vec3(.92,1.,1.),vec3(1.62,.66,.84))-.03); s.colour=mix(mix(vec3(.78,.67,.48),vec3(.52,.38,.22),h*.7),vec3(.35,.17,.06),edge); n=normalize(n+.6*vec3(0.,noise(q*13.)-.5,noise(q*13.+4.)-.5)); }
    else { float sl=0.; vec3 k=q-vec3(0,.52,0); for(int i=-1;i<3;i++){ float x=k.x+.42-float(i)*.62+k.z*.55; sl+=exp(-pow(x*6.,2.))*smoothstep(.12,.5,k.y)*smoothstep(.8,.2,abs(k.z)); } float c=cloud(q*3.2); s.colour=mix(vec3(.30,.13,.04),vec3(.52,.29,.10),smoothstep(.3,.7,c)); s.colour=mix(s.colour,vec3(.74,.53,.28),clamp(sl,0.,1.)*.85); float flour=smoothstep(.5,.75,cloud(q*8.+3.))*max(n.y,0.); s.colour=mix(s.colour,vec3(.82,.76,.66),flour*.55); } s.rough=.75; s.shine=.6; }
  else if(id<6.5){ vec3 q=p; float g=cloud(vec3(q.x*.9,q.z*9.,1.)), r=sin((q.z*9.+cloud(q*vec3(.6,1.,2.))*6.)*2.)*.5+.5; s.colour=mix(vec3(.21,.105,.05),vec3(.38,.215,.11),g*.7+r*.3); s.rough=.5; }
  else if(id<7.5){ vec3 q=p-vec3(-5.55,0.,-.35); float a=atan(q.x,q.z); if(q.y>.55&&q.y<1.5&&abs(a-.35)<.95){ s.colour=vec3(.74,.69,.58); s.rough=.85; s.shine=.3; float f=step(abs(abs(q.y-1.025)-.40),.012)*step(abs(a-.35),.86)+step(abs(abs(a-.35)-.86),.022)*step(abs(q.y-1.025),.40); float w=smoothstep(.012,.0,abs(length(vec2((a-.35)*.5,q.y-1.13))-.13))+smoothstep(.015,.0,abs(q.y-.80))*step(abs(a-.35),.42); s.colour=mix(s.colour,vec3(.16,.08,.05),clamp(f+w,0.,1.)); } else { s.colour=vec3(.012,.026,.013); s.rough=.07; s.shine=1.3; } }
  else if(id<8.5){ s.colour=vec3(.115,.075,.05)*(.7+.6*cloud(p*14.)); s.rough=.8; }
  else if(id<9.5){ s.colour=mix(vec3(.085,.135,.035),vec3(.28,.20,.05),smoothstep(.45,.7,cloud(p*3.+2.))); s.rough=.42; }
  else if(id<10.5){ vec3 q=p-vec3(-1.02,.15,.75); q.xz*=turn(.5); float d=length(q.xz*vec2(1.12,1.))-.76+.05*sin(atan(q.z,q.x)*3.+1.); float h=smoothstep(.55,.66,noise(q*vec3(12.,4.,12.))); s.colour=mix(mix(vec3(.80,.70,.52),vec3(.56,.42,.25),h*.7),vec3(.34,.17,.06),smoothstep(-.09,-.03,d)); s.rough=.9; s.shine=.3; n=normalize(n+.55*vec3(noise(q*12.)-.5,0.,noise(q*12.+4.)-.5)); }
  else if(id<11.5){ s.colour=vec3(.74,.73,.70); s.metal=1.; s.rough=.24; }
  else if(id<12.5){ s.colour=vec3(.10,.055,.03)*(.7+.6*cloud(p*vec3(3.,20.,20.))); s.rough=.4; }
  else if(id<13.5){ s.colour=vec3(.78,.53,.23); s.metal=1.; s.rough=.3+.2*cloud(p*5.); }
  else if(id<14.5){ s.colour=vec3(.80,.74,.60); s.rough=.5; }
  else { s.colour=vec3(.10,.004,.012); s.rough=.06; } }

void eye(vec2 uv, out vec3 from, out vec3 to){ from=vec3(0.,3.5,14.5); to=vec3(uv.x*.285,uv.y*.285-.075,-1.); }
`;

/** A long table with the bread cut and nobody there yet. */
export const table: Scene = {
  width: 2400,
  height: 1350,
  code,
  exposure: { dark: 1.6, light: 1.05 },
};
