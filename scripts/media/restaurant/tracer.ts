/**
 * Follows light through a scene, as a camera would see it: it bounces off cloth, bread and plaster, and passes
 * through a wine glass. A scene is a function in GLSL that says how far a point is from the nearest thing. By
 * night one lamp hangs over it, and by day the sun comes through a window on the left.
 */
import type { Browser } from "@playwright/test";

export interface Scene {
  /** In pixels. */
  width: number;
  height: number;
  /**
   * `vec2 map(vec3 p)`: the distance to the nearest thing, and the number of what it is made of.
   * `float glass(vec3 p)`: the distance to glass, which one can look through.
   * `void look(float id, vec3 p, inout vec3 n, out Stuff s)`: what it is made of.
   * `void eye(vec2 uv, out vec3 from, out vec3 to)`: the ray of a point of the picture, whose `uv` is 0,0 in the
   * middle, and 1 high from there to the upper edge.
   */
  code: string;
  /** How bright the picture is, by night and by day. */
  exposure: { dark: number; light: number };
}

/** How often each point of the picture is looked at. More of it is less grain. */
const PASSES = 1400;

const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D last; uniform float pass; uniform vec2 size; uniform bool DAY;
out vec4 color;
uint state;
float dice(){ state = state*747796405u+2891336453u; uint w=((state>>((state>>28u)+4u))^state)*277803737u; return float((w>>22u)^w)/4294967296.; }
struct Stuff { vec3 colour; float rough; float shine; float metal; vec3 glow; };

/* Noise that is the same every time. */
float hash(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float noise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float cloud(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }

/* Shapes. */
float ball(vec3 p, float r){ return length(p)-r; }
float egg(vec3 p, vec3 r){ float k=length(p/r); return k*(k-1.)/max(length(p/(r*r)),1e-4); }
float box(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rod(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r; }
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return (length(pa-ba*h)-mix(ra,rb,h))*.9; }
float disc(vec3 p, float r, float h, float e){ vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h)+e; return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float ring(vec3 p, float r, float t){ return length(vec2(length(p.xz)-r,p.y))-t; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
float melt(float a, float b, float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float cut(float a, float b, float k){ return -melt(-a,-b,k); }
mat2 turn(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
void put(inout vec2 all, float d, float id){ if(d<all.x) all=vec2(d,id); }
/* A leaf along x, as long as 2, with a fold in the middle. */
float leaf(vec3 p, float bend){ p.y-=bend*p.x*p.x-abs(p.z)*.35; float w=.42*(1.-p.x*p.x)*(1.-.25*p.x); vec2 q=vec2(abs(p.z)-max(w,0.), abs(p.y)-.012); float e=max(abs(p.x)-1.,0.); return (length(max(vec3(q,e),0.))+min(max(q.x,q.y),0.))*.6; }
`;

const LIGHT = `
/* The lamp hangs over the middle, and its shade keeps the light from the ceiling. */
#ifndef LAMP
#define LAMP vec3(0.,6.1,.5)
#endif
#ifndef LAMP_SIZE
#define LAMP_SIZE .3
#endif
#ifndef LAMP_LIGHT
#define LAMP_LIGHT vec3(1.,.68,.36)*560.
#endif
#ifndef SUN
#define SUN normalize(vec3(-.8,.5,.42))
#endif
#ifndef SUN_LIGHT
#define SUN_LIGHT vec3(1.,.84,.62)*2.6
#endif
#ifndef ROOM
#define ROOM (DAY ? vec3(.80,.78,.77) : vec3(.012,.010,.011))
#endif
#ifndef WINDOW
/* Three panes by three, in the wall on the left. */
float window(vec3 p, vec3 to){ if(to.x>-.01) return 0.; float t=(-10.-p.x)/to.x; if(t<0.) return 0.; vec3 q=p+to*t; vec2 w=vec2((q.z+4.2)/9.4,(q.y-1.2)/8.2); if(w.x<0.||w.x>1.||w.y<0.||w.y>1.) return 0.; vec2 f=abs(fract(w*vec2(3.,3.))-.5); return step(max(f.x,f.y),.455); }
#define WINDOW 1
#endif
#ifndef SHADE
#define SHADE smoothstep(.44,.70,-to.y)
#endif
float shade(vec3 to){ return SHADE; }
#ifndef AROUND
vec3 around(vec3 to){ return ROOM; }
#endif

vec2 march(vec3 from, vec3 to, float far){ float t=.002; vec2 h; for(int i=0;i<220;i++){ h=map(from+to*t); if(h.x<.0006*(1.+t*.15)) return vec2(t,h.y); t+=h.x*.86; if(t>far) break; } return vec2(far+1.,-1.); }
float pane(vec3 from, vec3 to, float far){ float t=.004; for(int i=0;i<120;i++){ float d=glass(from+to*t); if(d<.0008) return t; t+=max(d*.9,.0006); if(t>far) break; } return far+1.; }
bool free(vec3 from, vec3 to, float far){ return march(from,to,far).x>far; }
vec3 normalOf(vec3 p){ vec2 e=vec2(.0009,-.0009); return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x); }
vec3 paneNormal(vec3 p){ vec2 e=vec2(.001,-.001); return normalize(e.xyy*glass(p+e.xyy)+e.yyx*glass(p+e.yyx)+e.yxy*glass(p+e.yxy)+e.xxx*glass(p+e.xxx)); }
vec3 anyway(){ float z=dice()*2.-1., a=dice()*6.2831853; return vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z); }

/* What a surface gives back of light that comes from one side. */
vec3 answer(Stuff s, vec3 n, vec3 v, vec3 l){
  float nl=max(dot(n,l),0.); if(nl<=0.) return vec3(0);
  vec3 h=normalize(v+l); float a=max(s.rough*s.rough,.004), nh=max(dot(n,h),0.), nv=max(dot(n,v),.02);
  float d=a*a/(3.14159*pow(nh*nh*(a*a-1.)+1.,2.)), k=a*.5, g=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.);
  vec3 f0=mix(vec3(.04)*s.shine,s.colour,s.metal), f=f0+(1.-f0)*pow(1.-max(dot(h,v),0.),5.)*mix(s.shine,1.,s.metal);
  return (s.colour*(1.-s.metal)*(1.-f)/3.14159+min(d*g,60.)*f)*nl; }

vec3 follow(vec3 from, vec3 to){
  vec3 sum=vec3(0), left=vec3(1); bool plain=true; int panes=0;
  for(int bounce=0; bounce<32; bounce++){
    vec2 hit=march(from,to,60.);
    float g=pane(from,to,min(hit.x,60.));
    if(g<min(hit.x,60.) && panes<24){
      panes++; vec3 p=from+to*g, n=paneNormal(p); float c=abs(dot(n,to)), f=.045+.955*pow(1.-c,5.);
      if(dice()<f){ if(dot(n,to)>0.) n=-n; to=reflect(to,n); from=p+n*.004; plain=true; } else { from=p+to*.012; left*=vec3(.985,.99,.985); }
      continue; }
    /* The lamp itself, in something that mirrors it. */
    if(plain && !DAY && bounce+panes>0){ vec3 o=from-LAMP; float b=dot(o,to), q=b*b-dot(o,o)+LAMP_SIZE*LAMP_SIZE; if(q>0. && -b-sqrt(q)>0. && -b-sqrt(q)<hit.x){ sum+=left*min(LAMP_LIGHT/(4.*3.14159*3.14159*LAMP_SIZE*LAMP_SIZE)*shade(-to),vec3(40.)); break; } }
    if(hit.y<0.){
      #ifndef OUTSIDE
      if(DAY && plain) sum+=left*window(from,to)*vec3(5.5,6.,6.6);
      #endif
      sum+=left*around(to); break; }
    vec3 p=from+to*hit.x, n=normalOf(p); Stuff s; s.glow=vec3(0); s.metal=0.; s.shine=1.; s.rough=.8; look(hit.y,p,n,s);
    if(dot(n,to)>0.) n=normalize(n-1.02*dot(n,to)*to);
    sum+=left*s.glow; vec3 v=-to, q=p+n*.003;
    if(DAY){
      vec3 l=normalize(SUN+anyway()*.012); if(dot(n,l)>0.){ float w=window(q,l); if(w>0. && free(q,l,30.)) sum+=left*answer(s,n,v,l)*SUN_LIGHT*3.14159*w; }
      #ifdef PANES
      vec3 at=vec3(-10.,1.2+dice()*8.2,-4.2+dice()*9.4), d=at-q; float r=length(d); l=d/r; if(dot(n,l)>0. && l.x<0.){ float w=window(q,l); if(w>0. && free(q,l,r)) sum+=left*answer(s,n,v,l)*PANES*(-l.x)*77./(r*r); }
      #endif
    } else {
      vec3 at=LAMP+anyway()*LAMP_SIZE, d=at-q; float r=length(d); vec3 l=d/r; float w=shade(-l); if(w>0. && dot(n,l)>0. && free(q,l,r-LAMP_SIZE*1.05)) sum+=left*answer(s,n,v,l)*LAMP_LIGHT/(4.*3.14159*r*r)*w;
    }
    vec3 f0=mix(vec3(.04)*s.shine,s.colour,s.metal), f=f0+(1.-f0)*pow(1.-max(dot(n,v),0.),5.)*mix(s.shine,1.,s.metal)*(1.-s.rough*.75);
    float chance=clamp(max(f.x,max(f.y,f.z)),.02,.98); if(s.metal>.5) chance=.98;
    if(dice()<chance){ to=normalize(reflect(to,n)+anyway()*s.rough*s.rough); if(dot(to,n)<=0.) break; left*=f/chance; plain=s.rough<.12; }
    else { to=normalize(n+anyway()*.999); left*=s.colour*(1.-s.metal)/(1.-chance); plain=false; }
    from=q; float most=max(left.x,max(left.y,left.z)); if(bounce>2){ if(dice()>most) break; left/=most; }
  }
  return min(sum,vec3(DAY?10.:7.)); }

void main(){
  ivec2 at=ivec2(gl_FragCoord.xy); state=uint(at.x)*1973u+uint(at.y)*9277u+uint(pass)*26699u+91u; dice(); dice();
  vec2 uv=(gl_FragCoord.xy+vec2(dice(),dice())-.5-size*.5)/(size.y*.5); vec3 from,to; eye(uv,from,to);
  vec3 c=follow(from,normalize(to)); if(any(isnan(c))||any(isinf(c))) c=vec3(0);
  color=texelFetch(last,at,0)+vec4(c,1.); }
`;

/** From light to colours: bright places run into white softly, as on film. */
const SHOW = `#version 300 es
precision highp float; uniform sampler2D last; uniform float exposure; uniform vec2 size; out vec4 color;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec4 s=texelFetch(last,ivec2(gl_FragCoord.xy),0); vec3 c=film(s.rgb/s.a*exposure);
  c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
  /* A trace of grain, or dark walls show steps. */
  c+=(hash(gl_FragCoord.xy)-.5)*2.2/255.; color=vec4(c,1.); }`;

/** Draws a scene by day or by night, and gives it back as a PNG. */
export async function draw(
  browser: Browser,
  { width, height, code, exposure }: Scene,
  mode: "light" | "dark",
  passes = PASSES,
): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width, height } });
  try {
    await page.setContent(`<style>*{margin:0}canvas{display:block}</style><canvas></canvas>`);
    const wrong = await page.evaluate(
      async ({ width, height, trace, show, day, exposure, passes }) => {
        const canvas = document.querySelector("canvas") as HTMLCanvasElement;
        Object.assign(canvas, { width, height });
        const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
        if (!gl?.getExtension("EXT_color_buffer_float"))
          return "this browser has no WebGL 2 with floats";
        const programOf = (source: string) => {
          const program = gl.createProgram() as WebGLProgram;
          const corners =
            "#version 300 es\nvoid main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1); }";
          for (const [kind, text] of [
            [gl.VERTEX_SHADER, corners],
            [gl.FRAGMENT_SHADER, source],
          ] as const) {
            const shader = gl.createShader(kind) as WebGLShader;
            gl.shaderSource(shader, text);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
              throw new Error(gl.getShaderInfoLog(shader) ?? "a shader");
            gl.attachShader(program, shader);
          }
          gl.linkProgram(program);
          return program;
        };
        const [tracer, shower] = [programOf(trace), programOf(show)];
        const buffers = [0, 1].map(() => {
          const texture = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          const frame = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
          return { texture, frame };
        });
        gl.viewport(0, 0, width, height);
        const set = (program: WebGLProgram, name: string) => gl.getUniformLocation(program, name);
        // biome-ignore lint/correctness/useHookAtTopLevel: WebGL names it so, and it is no hook of React.
        gl.useProgram(tracer);
        gl.uniform2f(set(tracer, "size"), width, height);
        gl.uniform1i(set(tracer, "DAY"), day ? 1 : 0);
        for (let pass = 0; pass < passes; pass++) {
          gl.uniform1f(set(tracer, "pass"), pass);
          gl.bindTexture(gl.TEXTURE_2D, buffers[pass % 2]?.texture ?? null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[(pass + 1) % 2]?.frame ?? null);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          // The screen of whoever works beside it gets its turn too.
          if (pass % 8 === 7) {
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
            await new Promise((done) => setTimeout(done));
          }
        }
        // biome-ignore lint/correctness/useHookAtTopLevel: WebGL names it so, and it is no hook of React.
        gl.useProgram(shower);
        gl.uniform1f(set(shower, "exposure"), exposure);
        gl.bindTexture(gl.TEXTURE_2D, buffers[passes % 2]?.texture ?? null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        const wrong = gl.getError();
        return wrong ? `WebGL says ${wrong}` : "";
      },
      {
        width,
        height,
        trace: COMMON + code + LIGHT,
        show: SHOW,
        day: mode === "light",
        exposure: exposure[mode],
        passes,
      },
    );
    if (wrong) throw new Error(wrong);
    return await page.screenshot();
  } finally {
    await page.close();
  }
}
