/**
 * What the pictures of the template Agency are made with: an office that builds nothing but stairs shows card
 * models of them, one unit to the metre, in daylight from the left. tracer.ts of Restaurant follows the light.
 */
import type { Scene } from "../restaurant/tracer.ts";

/** One look at a model: where the camera stands, what it looks at, and how narrow it sees. */
export interface View {
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  /** Half of the picture's height, seen from one metre away: smaller is nearer. */
  lens: number;
  /** How bright, where one stands darker than the others. */
  exposure?: number;
}

export interface Model {
  /**
   * GLSL. `void model(vec3 p, inout vec2 all)` puts things into the scene, and
   * `void paint(float id, vec3 p, inout Stuff s)` says what is made of something of its own, from 20 on.
   */
  code: string;
  /** The sheet that the model stands on, and that hangs behind it, in linear light. */
  paper: readonly [number, number, number];
  /** Where the sun stands. */
  sun?: readonly [number, number, number];
  /** How far behind the model the sheet goes up. */
  back?: number;
}

const vec = (of: readonly number[]) => `vec3(${of.map((one) => one.toFixed(4)).join(",")})`;

/** What things are made of. The numbers are those that `put` takes. */
const COMMON = `
#define OUTSIDE
#define WINDOW 1
float window(vec3 p, vec3 to){ return 1.; }
#define PAPER 1.
#define CARD 2.
#define LIME 3.
#define INK 4.
#define WOOD 5.
#define GREY 6.
#define SKIN 7.
#define PANE 8.
#define GREEN 9.
#define CLOTH 10.

/* A box from one corner to the other. */
float block(vec3 p, vec3 a, vec3 b){ vec3 c=(a+b)*.5; return box(p-c,(b-a)*.5,.004); }

/* Steps that go up along x from the origin, with nothing below but themselves. n: how many, r and g: how high and
   how deep, w: how wide, from z=0. t: how thick a step is, or 0. for one that is full down to the ground. */
float steps(vec3 p, float n, float r, float g, float w, float t){
  vec2 along=normalize(vec2(g,r));
  float slope=dot(p.xy-vec2(0.,r),vec2(-along.y,along.x));
  float side=max(-p.z,p.z-w), ends=max(-p.x,p.x-n*g);
  float far=max(slope,max(side,ends));
  if(t>0.) far=max(far,-slope-(t+r)*1.2);
  if(far>g) return far;
  float k=clamp(floor(p.x/g),0.,n-1.), d=9.;
  for(float i=-2.;i<=2.;i++){ float at=clamp(k+i,0.,n-1.); float top=(at+1.)*r, foot=t>0.?top-t:-.0;
    d=min(d,box(p-vec3((at+.5)*g,(top+foot)*.5,w*.5),vec3(g*.5+(t>0.?.02:.001),(top-foot)*.5,w*.5),.004)); }
  return d; }

/* The slab below such steps. */
float slab(vec3 p, float n, float r, float g, float w, float t){
  vec2 along=normalize(vec2(g,r)); float d=dot(p.xy,vec2(-along.y,along.x)), l=dot(p.xy,along), L=length(vec2(n*g,n*r));
  vec3 q=vec3(l-L*.5,d+t*.5,p.z-w*.5); return box(q,vec3(L*.5,t*.5,w*.5),.004); }

/* A rail beside them, z: on which side. Its posts stand on every m-th step. */
float rail(vec3 p, float n, float r, float g, float z, float m){
  vec3 a=vec3(g*.5,r+.92,z), b=vec3((n-.5)*g,n*r+.92,z);
  float d=rod(p,a,b,.032); if(d>1.4) return d*.9;
  float k=clamp(floor(p.x/g/m+.5)*m,0.,n-1.);
  float at=(min(k,n-1.)+.5)*g; d=min(d,rod(p,vec3(at,(k+1.)*r,z),vec3(at,(k+1.)*r+.92,z),.018));
  d=min(d,rod(p,vec3(g*.5,r,z),vec3(g*.5,r+.92,z),.018)); return min(d,rod(p,vec3((n-.5)*g,n*r,z),vec3((n-.5)*g,n*r+.92,z),.018)); }

/* Somebody, h metres high, who looks along x. pace: how far the feet are apart. */
void person(vec3 p, float h, float pace, float coat, inout vec2 all){
  p/=h; float near=length(p-vec3(0.,.5,0.))-.62; if(near>.3){ all=near*h<all.x?vec2(near*h,coat):all; return; }
  float d=cone(p,vec3(0.,.47,0.),vec3(.012,.79,0.),.082,.066);
  d=melt(d,rod(p,vec3(.01,.795,-.075),vec3(.01,.795,.075),.045),.05);
  d=melt(d,cone(p,vec3(0.,.50,0.),vec3(-.004,.33,0.),.088,.106),.04);
  float arms=min(rod(p,vec3(.012,.785,.105),vec3(.05+pace*.25,.50,.13),.026),rod(p,vec3(.012,.785,-.105),vec3(.02-pace*.25,.50,-.13),.026));
  put(all,min(d,arms)*h*.9,coat);
  float legs=min(cone(p,vec3(0.,.38,.036),vec3(pace*.5,.035,.046),.044,.028),cone(p,vec3(0.,.38,-.036),vec3(-pace*.5,.035,-.046),.044,.028));
  legs=min(legs,min(rod(p,vec3(pace*.5-.01,.022,.05),vec3(pace*.5+.06,.018,.055),.022),rod(p,vec3(-pace*.5-.01,.022,-.05),vec3(-pace*.5+.06,.018,-.055),.022)));
  put(all,legs*h*.9,INK);
  put(all,egg(p-vec3(.022,.925,0.),vec3(.058,.072,.052))*h,SKIN);
  put(all,max(egg(p-vec3(.006,.940,0.),vec3(.068,.074,.062)),dot(p-vec3(.03,.93,0.),normalize(vec3(1.,-.75,0.))))*h,INK); }

/* Somebody who sits, on a seat as high as y=0. */
void sitter(vec3 p, float h, float coat, inout vec2 all){
  p/=h; float near=length(p-vec3(.08,.12,0.))-.5; if(near>.3){ all=near*h<all.x?vec2(near*h,coat):all; return; }
  float d=cone(p,vec3(0.,.06,0.),vec3(.03,.34,0.),.082,.066);
  d=melt(d,rod(p,vec3(.03,.345,-.075),vec3(.03,.345,.075),.045),.05);
  d=min(d,min(rod(p,vec3(.035,.335,.105),vec3(.17,.16,.06),.026),rod(p,vec3(.035,.335,-.105),vec3(.17,.16,-.06),.026)));
  put(all,d*h*.9,coat);
  float legs=min(cone(p,vec3(0.,.05,.05),vec3(.25,.055,.055),.055,.045),cone(p,vec3(0.,.05,-.05),vec3(.25,.055,-.055),.055,.045));
  legs=min(legs,min(cone(p,vec3(.25,.055,.055),vec3(.255,-.2,.055),.043,.028),cone(p,vec3(.25,.055,-.055),vec3(.255,-.2,-.055),.043,.028)));
  put(all,legs*h*.9,INK);
  put(all,egg(p-vec3(.06,.475,0.),vec3(.058,.072,.052))*h,SKIN);
  put(all,max(egg(p-vec3(.044,.490,0.),vec3(.068,.074,.062)),dot(p-vec3(.068,.48,0.),normalize(vec3(1.,-.75,0.))))*h,INK);
  /* A book. */
  put(all,box(p-vec3(.20,.185,0.),vec3(.045,.006,.07),.004)*h,CARD); }

/* A tree of the sort that stands in models: a stem, and a ball of moss. */
void tree(vec3 p, float h, inout vec2 all){
  float near=length(p-vec3(0.,h*.55,0.))-h*.65; if(near>.4){ all=near<all.x?vec2(near,GREEN):all; return; }
  put(all,rod(p,vec3(0.),vec3(0.,h*.6,0.),.02*h),WOOD);
  float d=length(p-vec3(0.,h*.72,0.))-h*.27; if(d<.3) d+=(-.22*(noise(p*6./h*1.6)-.4)-.10*(noise(p*26./h)-.5))*h*.34; put(all,d*.55,GREEN); }

/* Windows in rows and storeys, cut into a wall that faces z: how far it is to the nearest one. u: from the lower left
   corner of all of them, size: of one, cell: from one to the next, count: how many. */
float windows(vec2 u, vec2 size, vec2 cell, vec2 count){ vec2 k=clamp(floor(u/cell),vec2(0.),count-1.); vec2 q=abs(u-(k+.5)*cell)-size*.5; return length(max(q,0.))+min(max(q.x,q.y),0.); }

float glass(vec3 p){ return 99.; }
`;

const paint = (paper: readonly number[]) => `
void look(float id, vec3 p, inout vec3 n, out Stuff s){
  s.colour=vec3(.80,.79,.765); s.rough=.9; s.shine=.35; s.metal=0.; s.glow=vec3(0);
  if(id<1.5) s.colour=${vec(paper)};
  else if(id<2.5){ s.colour*=.985+.03*noise(p*90.); }
  else if(id<3.5){ s.colour=vec3(.47,.73,.022); s.rough=.42; s.shine=1.; }
  else if(id<4.5){ s.colour=vec3(.035,.036,.04); s.rough=.6; }
  else if(id<5.5){ float w=cloud(vec3(p.x*1.4,p.y*9.,p.z*9.)); s.colour=mix(vec3(.56,.36,.19),vec3(.70,.50,.29),w); }
  else if(id<6.5) s.colour=vec3(.34,.345,.35)*(.92+.16*noise(p*60.));
  else if(id<7.5) s.colour=vec3(.52,.33,.22);
  else if(id<8.5){ s.colour=vec3(.10,.13,.15); s.rough=.08; s.shine=1.3; }
  else if(id<9.5) s.colour=mix(vec3(.24,.25,.20),vec3(.42,.42,.35),noise(p*9.));
  else if(id<10.5) s.colour=vec3(.62,.61,.59);
  else paint(id,p,s); }
`;

/** White where something of the model is, and black where one sees its sheet. */
const outline = `
void look(float id, vec3 p, inout vec3 n, out Stuff s){ s.colour=vec3(0); s.rough=1.; s.shine=0.; s.metal=0.; s.glow=vec3(id<1.5?0.:40.); }
`;

const eye = ({ from, to, lens }: View) => `
void eye(vec2 uv, out vec3 from, out vec3 to){ from=${vec(from)}; vec3 f=normalize(${vec(to)}-from), r=normalize(cross(f,vec3(0.,1.,0.))), u=cross(r,f); to=f+(r*uv.x+u*uv.y)*${lens.toFixed(4)}; }
`;

/** One look at a model, as tracer.ts takes it, or with `shape` only where it is in the picture, to cut it out. */
export const photograph = (
  model: Model,
  view: View,
  width: number,
  height: number,
  shape = false,
): Scene => ({
  width,
  height,
  exposure: { dark: 1, light: view.exposure ?? 0.62 },
  code: `${COMMON}
#define SUN normalize(${vec(model.sun ?? [-0.55, 0.78, 0.42])})
#define SUN_LIGHT vec3(1.,.93,.82)*1.75
#define BACK ${(model.back ?? 16).toFixed(1)}
#define BEND ${Math.min(9, (model.back ?? 16) * 0.55).toFixed(1)}
#define AROUND
vec3 around(vec3 to){ return mix(${vec(model.paper)}*1.05,vec3(.74,.82,.92),smoothstep(-.05,.75,to.y))*1.02; }
${model.code}
/* The sheet is bent up behind the model, so there is no edge. */
vec2 map(vec3 p){ vec2 q=vec2(p.y,p.z+BACK); float d=min(q.x,q.y); if(q.x<BEND&&q.y<BEND) d=BEND-length(BEND-min(q,BEND));
  vec2 all=vec2(d,PAPER); model(p,all); return all; }
${shape ? outline : paint(model.paper)}${eye(view)}`,
});
