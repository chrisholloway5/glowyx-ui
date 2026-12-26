/** The people of the office as they stand in its models: figures of card and felt, a hand high. */
import type { Model, View } from "./kit.ts";

type Colour = readonly [number, number, number];

interface Figure {
  /** In metres. */
  height: number;
  coat: Colour;
  legs: Colour;
  skin: Colour;
  hair: Colour;
  /** GLSL for the hair: `h` is the point, with the middle of the head at 0, looking along x. */
  cut: string;
  /** What they have with them. `p` is the point in units of their height, `all` the scene. */
  with?: string;
  /** How far the feet are apart, and which way they look, in radians. */
  pace?: number;
  /** How much higher the foot behind stands, in metres, for somebody on a stair. The one in front, if it is less than 0. */
  behind?: number;
  turn?: number;
  /** A skirt or a long coat down to here, from 0 to 1. */
  hem?: number;
  /** The left and the right hand, in units of their height. */
  hands?: readonly [readonly [number, number, number], readonly [number, number, number]];
}

const vec = (of: readonly number[]) => `vec3(${of.map((one) => one.toFixed(4)).join(",")})`;

const SHORT =
  "max(egg(h-vec3(-.010,.014,0.),vec3(.066,.070,.060)),dot(h-vec3(.010,.012,0.),normalize(vec3(1.,-.9,0.))))";
const cuts = {
  short: SHORT,
  bun: `min(${SHORT},ball(h-vec3(-.062,.052,0.),.034))`,
  long: `min(${SHORT},max(cone(h,vec3(-.022,.0,0.),vec3(-.030,-.135,0.),.060,.052),dot(h-vec3(-.004,0.,0.),vec3(1.,0.,0.))))`,
  curls:
    "max(ball(h-vec3(-.014,.022,0.),.088)-.012*noise(h*70.),dot(h-vec3(.012,.004,0.),normalize(vec3(1.,-.55,0.))))",
  cap: `min(max(egg(h-vec3(-.004,.018,0.),vec3(.068,.066,.060)),-h.y+.014),box(h-vec3(.066,.016,0.),vec3(.034,.004,.040),.004))`,
  scarf:
    "max(egg(h-vec3(-.012,-.004,0.),vec3(.074,.086,.068)),dot(h-vec3(.026,0.,0.),vec3(1.,0.,0.)))",
  plait: `min(${SHORT},cone(h,vec3(-.058,.01,0.),vec3(-.075,-.175,.02),.026,.014))`,
  bald: "9.",
} as const;

const figure = (one: Figure): Model => ({
  paper: [0.3, 0.31, 0.315],
  sun: [-0.5, 0.7, 0.62],
  back: 5,
  code: `
#define COAT 21.
#define LEGS 22.
#define FACE 23.
#define HAIR 24.
void model(vec3 w, inout vec2 all){
  vec3 p=w; p.xz*=turn(-${(one.turn ?? 1.15).toFixed(3)}); p/=${one.height.toFixed(3)}; float H=${one.height.toFixed(3)}*.85; float pace=${(one.pace ?? 0.12).toFixed(3)};
  float up=${((one.behind ?? 0) / one.height).toFixed(4)}; vec2 foot=vec2(max(-up,0.),max(up,0.)); p.y-=max(foot.x,foot.y)*.5; foot-=max(foot.x,foot.y)*.5;
  vec2 my=vec2(9.,0.);
  float hem=${(one.hem ?? 0.36).toFixed(3)};
  float d=cone(p,vec3(0.,.50,0.),vec3(.012,.785,0.),.078,.062); d=melt(d,rod(p,vec3(.008,.792,-.082),vec3(.008,.792,.082),.040),.05);
  d=melt(d,cone(p,vec3(0.,.52,0.),vec3(-.004,hem,0.),.082,.100+.06*(.40-min(hem,.40))),.05); d=max(d,hem-.055-p.y);
  vec3 L=${vec(one.hands?.[0] ?? [0.06, 0.475, 0.135])}, R=${vec(one.hands?.[1] ?? [-0.02, 0.475, -0.135])};
  vec3 le=mix(vec3(.010,.785,.105),L,.5)+vec3(-.022,-.012,.018), re=mix(vec3(.010,.785,-.105),R,.5)+vec3(-.022,-.012,-.018);
  d=melt(d,min(min(cone(p,vec3(.010,.785,.105),le,.030,.027),cone(p,le,L,.027,.021)),min(cone(p,vec3(.010,.785,-.105),re,.030,.027),cone(p,re,R,.027,.021))),.018); put(my,d,COAT);
  put(my,min(ball(p-L-normalize(L-le)*.018,.020),ball(p-R-normalize(R-re)*.018,.020)),FACE);
  float legs=min(cone(p,vec3(0.,.42,.036),vec3(pace*.5,.04+foot.x,.044),.046,.030),cone(p,vec3(0.,.42,-.036),vec3(-pace*.5,.04+foot.y,-.044),.046,.030)); put(my,legs,LEGS);
  vec3 one=p-vec3(pace*.5,foot.x,.05), two=p-vec3(-pace*.5,foot.y,-.05); put(my,min(max(cone(one,vec3(-.015,.022,0.),vec3(.062,.016,.006),.026,.020),-one.y+.002),max(cone(two,vec3(-.015,.022,0.),vec3(.062,.016,-.006),.026,.020),-two.y+.002)),INK);
  put(my,rod(p,vec3(.012,.80,0.),vec3(.018,.87,0.),.026),FACE);
  vec3 h=p-vec3(.024,.918,0.); float face=egg(h,vec3(.054,.068,.050)); face=melt(face,ball(h-vec3(.053,-.006,0.),.008),.014); face=min(face,min(ball(h-vec3(-.002,-.004,.051),.011),ball(h-vec3(-.002,-.004,-.051),.011))); put(my,face,FACE);
  put(my,${one.cut},HAIR);
  ${(one.with ?? "").replaceAll("all,", "my,")}
  put(all,my.x*H,my.y); }
void paint(float id, vec3 p, inout Stuff s){ float felt=.90+.2*noise(p*70.);
  if(id<21.5) s.colour=${vec(one.coat)}*felt; else if(id<22.5) s.colour=${vec(one.legs)}*felt; else if(id<23.5){ s.colour=${vec(one.skin)}; s.rough=.7; } else s.colour=${vec(one.hair)}*felt; }
`,
});

/** All of them stand in the same light, and the camera in the same place. */
export const portrait: View = { from: [0.6, 1.35, 6.2], to: [0, 0.9, 0], lens: 0.182 };

const INK: Colour = [0.045, 0.047, 0.052];
const LIME: Colour = [0.47, 0.73, 0.022];
const FELT: Colour = [0.62, 0.61, 0.59];
const GREY: Colour = [0.22, 0.225, 0.23];

export const people: Readonly<Record<string, Model>> = {
  // With a rod to measure a storey, twice as high as she is.
  orla: figure({
    ...{ height: 1.68, coat: LIME, legs: INK, skin: [0.68, 0.46, 0.35], hair: [0.34, 0.12, 0.045] },
    cut: cuts.bun,
    turn: 0.8,
    hands: [
      [0.15, 0.6, 0.18],
      [-0.03, 0.475, -0.135],
    ],
    with: "{ vec3 q=p-vec3(.175,.56,.20); put(all,box(q,vec3(.008,.56,.012),.002),mod(floor((p.y)*17.),2.)<.5?CARD:INK); }",
  }),
  // The other half: rolls of drawings under one arm.
  tomas: figure({
    ...{ height: 1.84, coat: INK, legs: GREY, skin: [0.6, 0.4, 0.29], hair: [0.33, 0.32, 0.31] },
    cut: `min(${cuts.short},max(egg(h-vec3(.012,-.030,0.),vec3(.050,.050,.050)),-dot(h-vec3(.012,-.022,0.),normalize(vec3(.5,-1.,0.)))))`,
    turn: 1.95,
    hands: [
      [0.13, 0.58, 0.07],
      [0.02, 0.475, -0.135],
    ],
    with: "put(all,min(rod(p,vec3(-.16,.70,.135),vec3(.22,.60,.125),.022),min(rod(p,vec3(-.13,.66,.150),vec3(.20,.555,.140),.019),rod(p,vec3(-.17,.665,.115),vec3(.17,.565,.100),.017))),CARD);",
  }),
  // The structure: with a model of a step on her palm.
  adaeze: figure({
    ...{
      height: 1.72,
      coat: FELT,
      legs: INK,
      skin: [0.16, 0.075, 0.04],
      hair: [0.02, 0.018, 0.017],
    },
    cut: cuts.curls,
    turn: 1.3,
    hem: 0.3,
    hands: [
      [0.17, 0.655, 0.06],
      [0.17, 0.655, -0.06],
    ],
    with: "for(int i=0;i<4;i++){ float f=float(i); put(all,block(p,vec3(.12,.675,.085-(f+1.)*.040),vec3(.21,.70+f*.030,.085-f*.040)),LIME); }",
  }),
  // The joiner, with a saw.
  ruairi: figure({
    ...{ height: 1.79, coat: GREY, legs: INK, skin: [0.7, 0.47, 0.37], hair: [0.42, 0.24, 0.07] },
    cut: cuts.cap,
    turn: 1.0,
    pace: 0.2,
    with: "{ vec3 q=p-vec3(-.03,.44,-.150); q.xy*=turn(.35); put(all,max(box(q-vec3(.12,-.02,0.),vec3(.15,.045,.003),.001),dot(q-vec3(.12,.02,0.),normalize(vec3(.16,1.,0.)))),CARD); put(all,box(q-vec3(-.045,-.01,0.),vec3(.030,.038,.010),.008),WOOD); }",
  }),
  // The steel, with a coil of cable.
  mirela: figure({
    ...{ height: 1.63, coat: INK, legs: GREY, skin: [0.6, 0.4, 0.28], hair: [0.055, 0.035, 0.025] },
    cut: cuts.plait,
    turn: 0.75,
    with: "{ vec3 q=p-vec3(.02,.655,.150); q=q.xzy; put(all,min(ring(q,.080,.011),min(ring(q-vec3(0.,.014,.004),.078,.010),ring(q-vec3(.004,-.013,0.),.082,.010))),LIME); }",
  }),
  // The building sites, on a bicycle that he pushes.
  joaquim: figure({
    ...{
      height: 1.76,
      coat: LIME,
      legs: INK,
      skin: [0.38, 0.21, 0.125],
      hair: [0.025, 0.02, 0.018],
    },
    cut: cuts.short,
    turn: 1.25,
    pace: 0.26,
    hands: [
      [0.17, 0.56, 0.15],
      [0.05, 0.475, -0.135],
    ],
    with: "{ vec3 q=p-vec3(.02,0.,.215); vec3 a=vec3(-.27,.185,0.), b=vec3(.30,.185,0.); put(all,min(ring((q-a).xzy,.172,.010),ring((q-b).xzy,.172,.010)),INK); vec3 s=vec3(-.10,.44,0.), t=vec3(.235,.45,0.), k=vec3(-.02,.18,0.); float f=min(min(rod(q,a,s,.008),rod(q,s,t,.010)),min(rod(q,t,k,.010),min(rod(q,k,s,.010),rod(q,k,a,.008)))); f=min(f,rod(q,t,b,.009)); f=min(f,rod(q,t,vec3(.215,.545,0.),.009)); f=min(f,rod(q,vec3(.215,.545,-.075),vec3(.215,.545,.075),.010)); put(all,f,CARD); put(all,box(q-vec3(-.115,.475,0.),vec3(.055,.012,.026),.010),INK); }",
  }),
  // The money, with a dog.
  hanneke: figure({
    ...{ height: 1.71, coat: FELT, legs: INK, skin: [0.72, 0.5, 0.41], hair: [0.7, 0.69, 0.66] },
    cut: cuts.short,
    turn: 1.6,
    hem: 0.2,
    hands: [
      [0.08, 0.5, 0.14],
      [-0.02, 0.475, -0.135],
    ],
    with: "{ vec3 q=p-vec3(.22,0.,.20); float f=min(cone(q,vec3(-.09,.17,0.),vec3(.08,.175,0.),.044,.048),min(cone(q,vec3(.08,.18,0.),vec3(.125,.245,0.),.034,.030),cone(q,vec3(.120,.255,0.),vec3(.185,.240,0.),.031,.015))); f=min(f,min(min(rod(q,vec3(-.10,.15,.025),vec3(-.105,.012,.028),.012),rod(q,vec3(-.10,.15,-.025),vec3(-.085,.012,-.028),.012)),min(rod(q,vec3(.08,.15,.025),vec3(.085,.012,.028),.012),rod(q,vec3(.08,.15,-.025),vec3(.070,.012,-.028),.012)))); f=min(f,cone(q,vec3(-.125,.195,0.),vec3(-.185,.265,0.),.011,.006)); f=min(f,min(cone(q,vec3(.105,.275,.022),vec3(.085,.235,.036),.013,.008),cone(q,vec3(.105,.275,-.022),vec3(.085,.235,-.036),.013,.008))); put(all,f,INK); put(all,rod(p,vec3(.083,.485,.14),vec3(.315,.23,.20),.0028),LIME); }",
  }),
  // The models, with a finished one of a tree.
  yuki: figure({
    ...{ height: 1.58, coat: INK, legs: INK, skin: [0.68, 0.48, 0.35], hair: [0.02, 0.018, 0.018] },
    cut: cuts.long,
    turn: 1.0,
    hands: [
      [0.13, 0.58, 0.13],
      [0.02, 0.475, -0.135],
    ],
    with: "{ vec3 q=p-vec3(.150,.60,.155); put(all,rod(q,vec3(0.),vec3(0.,.16,0.),.006),WOOD); float d=ball(q-vec3(0.,.205,0.),.070); if(d<.1) d+=-.030*(noise(q*46.)-.4); put(all,d*.6,GREEN); put(all,disc(q-vec3(0.,-.004,0.),.045,.006,.002),LIME); }",
  }),
  // Learning: with a ladder.
  femi: figure({
    ...{
      height: 1.81,
      coat: GREY,
      legs: INK,
      skin: [0.21, 0.105, 0.06],
      hair: [0.02, 0.018, 0.017],
    },
    cut: cuts.short,
    turn: 1.15,
    pace: 0.22,
    hands: [
      [0.06, 0.47, 0.15],
      [0.0, 0.475, -0.135],
    ],
    with: "{ vec3 q=p-vec3(.05,.40,.165); q.xy*=turn(-.10); float f=min(box(q-vec3(0.,.0,0.),vec3(.52,.012,.006),.003),box(q-vec3(0.,.115,0.),vec3(.52,.012,.006),.003)); float c=clamp(floor(q.x/.1+.5),-4.,4.)*.1; f=min(f,rod(q,vec3(c,0.,0.),vec3(c,.115,0.),.006)); put(all,f,WOOD); }",
  }),
};

/** Some who are on their way on a stair of 17 to 29 cm, seen from the side. */
export const walkers: Readonly<Record<string, Model>> = {
  down: figure({
    ...{ height: 1.7, coat: LIME, legs: INK, skin: [0.6, 0.4, 0.29], hair: [0.045, 0.03, 0.022] },
    cut: cuts.plait,
    turn: 0.22,
    pace: 0.171,
    behind: 0.17,
  }),
  child: figure({
    ...{
      height: 1.16,
      coat: FELT,
      legs: INK,
      skin: [0.38, 0.21, 0.125],
      hair: [0.02, 0.018, 0.017],
    },
    cut: cuts.curls,
    turn: 0.3,
    pace: 0.25,
    behind: 0.17,
    hem: 0.42,
    hands: [
      [0.13, 0.6, 0.16],
      [-0.12, 0.56, -0.15],
    ],
  }),
  up: figure({
    ...{ height: 1.78, coat: INK, legs: GREY, skin: [0.7, 0.48, 0.38], hair: [0.36, 0.2, 0.06] },
    cut: cuts.short,
    turn: 0.25,
    pace: 0.163,
    behind: -0.17,
    hands: [
      [0.12, 0.6, 0.13],
      [-0.05, 0.475, -0.135],
    ],
    with: "put(all,min(rod(p,vec3(-.16,.70,.135),vec3(.22,.60,.125),.022),rod(p,vec3(-.13,.66,.150),vec3(.20,.555,.140),.019)),CARD);",
  }),
};
