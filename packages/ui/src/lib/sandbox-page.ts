/*
 * A page by a stranger, such as one that a model wrote, for a frame in yours.
 *
 * It gets two frames, one in the other. The outer one is ours and holds the content policy. The page in the
 * inner one has that policy from its first letter on and can't take it off. And as the policy lets the
 * outer one have no frames from elsewhere, the page can't lead its own frame away either, which would
 * be a way round a closed network: `location = "https://example.com/?" + secret`.
 *
 * Neither ever gets `allow-same-origin`. With scripts that would let a page take its sandbox off, and
 * read your cookies.
 *
 * Kept free of "use client" so any module can import it.
 */

/** What a page may be allowed besides being there. */
export type SandboxRight = "scripts" | "forms" | "popups" | "downloads";

export interface SandboxPageOptions {
  /**
   * Default `["scripts", "forms"]`. Whatever isn't one of the four is left out. Without `"forms"` no form
   * tells its scripts of a press on its button either; where it may send to is up to `network`.
   */
  allow?: readonly SandboxRight[] | undefined;
  /** The origins it may load from and send to, such as `"https://api.example.com"`. Default: none. */
  network?: false | readonly string[] | undefined;
  /** What the page is, for screen readers. */
  title?: string | undefined;
}

export interface SandboxPageLine {
  /** `"blocked"` is an address that the policy or the sandbox has closed. */
  level: "log" | "info" | "warn" | "error" | "blocked";
  text: string;
  /** Where in the page an error was, from 1. */
  line?: number | undefined;
  column?: number | undefined;
}

/** What comes from the frame. */
export type SandboxNews =
  | { kind: "lines"; lines: SandboxPageLine[] }
  /** The page is there. */
  | { kind: "ready" }
  /** Something else is in the frame than the page: it tried to lead it elsewhere. */
  | { kind: "left" }
  /** What the page itself has sent to its parent. */
  | { kind: "message"; data: unknown };

const rights: Record<SandboxRight, string> = {
  scripts: "allow-scripts",
  forms: "allow-forms",
  popups: "allow-popups",
  downloads: "allow-downloads",
};

const usual: readonly SandboxRight[] = ["scripts", "forms"];

/** The `sandbox` attribute for some rights. An empty one allows nothing. */
export function sandboxTokens(allow: readonly SandboxRight[] = usual): string {
  return [...new Set(allow)]
    .filter((right) => Object.hasOwn(rights, right))
    .map((right) => rights[right])
    .join(" ");
}

/**
 * The origins among some addresses. Nothing else gets into the policy, or an address could end it: a host
 * may have a `;` or a `,` in it.
 */
function originsOf(network: SandboxPageOptions["network"]): string[] {
  return (network || []).flatMap((address) => {
    try {
      const { origin, protocol } = new URL(address);
      return /^(https?|wss?):$/.test(protocol) && !/[;,]/.test(origin) ? [origin] : [];
    } catch {
      return [];
    }
  });
}

/** The content policy for a page. */
export function sandboxPolicy({ allow = usual, network }: SandboxPageOptions = {}): string {
  const from = ["blob:", "data:", ...originsOf(network)].join(" ");
  return [
    "default-src 'none'",
    `script-src 'unsafe-inline' 'unsafe-eval' ${from}`,
    `style-src 'unsafe-inline' ${from}`,
    ...["img", "font", "media", "connect", "worker"].map((kind) => `${kind}-src ${from}`),
    "frame-src 'none'",
    "base-uri 'none'",
    `form-action ${(allow.includes("forms") && originsOf(network).join(" ")) || "'none'"}`,
  ].join("; ");
}

/** Marks our own messages. A page can write it too, and then only writes into its own console. */
const MARK = "glowyx-sandbox";
/** What addresses without a host are taken to be on: a place that never exists. */
const BASE = "https://page.invalid/";
/** So many lines at most wait to be sent, and so many signs of each. */
const [MOST, LONGEST] = [200, 2000];

/**
 * Runs in the page before anything of its own. It sends on what the page writes to the console and what
 * goes wrong, which would else look like an error of yours in the browser's own console. It gives it a
 * storage in memory, as the real one throws in a sandbox, and follows links to a place on the page, which
 * would else lead to yours.
 *
 * Two things reach out of a frame in some browsers, sandbox or not, and pages do them without harm in mind.
 * `history.back()` leads the whole tab back, and `focus()` takes the focus from whoever is writing in your
 * page. So the first does nothing, and the second waits until somebody is in the page.
 */
const probe = `(()=>{
const w=window,d=document,up=w.parent,post=up.postMessage.bind(up),later=w.setTimeout.bind(w);
if(d.currentScript)d.currentScript.remove();
const root=d.documentElement.dataset,popups="popups" in root;delete root.popups;
let lines=[],waits=false;
const send=()=>{waits=false;post({"${MARK}":"lines",lines},"*");lines=[]};
const show=(v)=>{try{
if(typeof v==="string")return v;
if(v instanceof Error)return v.stack&&v.stack.includes(v.message)?v.stack:String(v);
if(v instanceof Element)return v.cloneNode(false).outerHTML;
return v&&typeof v==="object"?JSON.stringify(v)||String(v):String(v)
}catch{return Object.prototype.toString.call(v)}};
const add=(level,text,line,column)=>{
lines.push({level,text:text.length>${LONGEST}?text.slice(0,${LONGEST})+"\\u2026":text,line,column});
if(lines.length>${MOST})lines.shift();
if(!waits){waits=true;later(send,50)}};
const isHere=()=>d.hasFocus()||navigator.userActivation?.isActive;
const within=(name,run,...kinds)=>{for(const kind of kinds){
const own=kind[name];
if(own)kind[name]=function(...all){return isHere()?own.apply(this,all):run(this,()=>own.apply(this,all))}}};
const html=HTMLElement.prototype,dialog=HTMLDialogElement.prototype;
within("focus",()=>{},w,html,SVGElement.prototype);
within("select",()=>{},HTMLInputElement.prototype,HTMLTextAreaElement.prototype);
const unseen=(at,run)=>{const was=at.inert;at.inert=true;try{return run()}finally{at.inert=was}};
for(const name of ["show","showModal"])within(name,unseen,dialog);
for(const name of ["showPopover","togglePopover"])within(name,unseen,html);
for(const name of ["back","forward","go"])History.prototype[name]=()=>add("blocked","history."+name+"()");
for(const level of ["log","info","warn","error","debug"]){
const own=console[level];
console[level]=(...all)=>{add(level==="debug"?"log":level,all.map(show).join(" "));own.apply(console,all)}}
const begin=()=>{
w.addEventListener("error",(e)=>{if(!e.message)return;
e.preventDefault();add("error",e.message,e.lineno||undefined,e.colno||undefined)});
w.addEventListener("unhandledrejection",(e)=>{e.preventDefault();add("error",show(e.reason))});
d.addEventListener("securitypolicyviolation",(e)=>add("blocked",e.blockedURI));
w.addEventListener("click",(e)=>{
const a=e.target instanceof Element&&e.target.closest("a[href]");
if(!a||e.defaultPrevented)return;
const to=a.getAttribute("href").trim();
if(/^(javascript|blob|data):/i.test(to)||a.hasAttribute("download"))return;
if(to[0]==="#"){
e.preventDefault();
let id=to.slice(1);try{id=decodeURIComponent(id)}catch{}
const place=d.getElementById(id);
if(place)place.scrollIntoView();else if(!id||id==="top")w.scrollTo(0,0);
return}
if(a.target==="_blank"&&popups)return;
e.preventDefault();add("blocked",to)});
post({"${MARK}":"begin"},"*")};
begin();
const memory=()=>{const all=new Map();return{
getItem:(k)=>all.has(String(k))?all.get(String(k)):null,setItem:(k,v)=>void all.set(String(k),String(v)),
removeItem:(k)=>void all.delete(String(k)),clear:()=>all.clear(),key:(i)=>[...all.keys()][i]??null,
get length(){return all.size}}};
for(const name of ["localStorage","sessionStorage"])try{w[name].length}catch{
try{Object.defineProperty(w,name,{value:memory(),configurable:true})}catch{}}
try{d.cookie}catch{Object.defineProperty(d,"cookie",{get:()=>"",set(){},configurable:true})}
const open=d.open,anew=()=>{if(d.readyState!=="loading"){open.call(d);begin()}};
d.open=(...all)=>all.length>2?open.apply(d,all):(anew(),d);
for(const name of ["write","writeln"]){const own=d[name];d[name]=(...all)=>{anew();own.apply(d,all)}}
})()`.replaceAll("\n", ""); // In one line, so that the page's own keep their numbers.

/**
 * Runs in the outer frame: it hands on what comes from the inner one, and from nobody else. Each time
 * the inner one loads, our script has to have begun in it. Else something other than the page is there,
 * as after a page has tried to lead its frame away. Firefox leaves the page where it is then.
 */
const relay = `(()=>{
let begins=0,loads=0;
const tell=(news)=>parent.postMessage(news,"*");
addEventListener("message",({source,data})=>{
const page=document.querySelector("iframe");
if(!page||source!==page.contentWindow)return;
const mark=data&&data["${MARK}"];
if(mark==="begin")begins++;
else tell(mark==="lines"?data:{"${MARK}":"message",data})});
document.addEventListener("securitypolicyviolation",({blockedURI})=>
tell({"${MARK}":"lines",lines:[{level:"blocked",text:blockedURI}]}));
document.addEventListener("load",({target})=>{
if(target.tagName!=="IFRAME")return;
const nth=++loads;
setTimeout(()=>tell({"${MARK}":nth>1&&begins<nth?"left":"ready"}),nth>1?100:0)},true)
})()`;

const inAttribute = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

/** Where the doctype ends, behind any comments. 0 without one. */
function endOfDoctype(html: string): number {
  // Step by step: one expression for all of it could take a stranger's page years to read.
  let at = html.length - html.trimStart().length;
  while (html.startsWith("<!--", at)) {
    const end = html.indexOf("-->", at + 4);
    if (end < 0) return 0;
    at = end + 3;
    while (/\s/.test(html.charAt(at))) at++;
  }
  const end = /^<!doctype$/i.test(html.slice(at, at + 9)) ? html.indexOf(">", at) : -1;
  return end + 1;
}

/** Puts a script first, on the same line. Only a doctype is before it, or a page is drawn by older rules. */
function withScript(html: string, script: string): string {
  const at = endOfDoctype(html);
  return `${html.slice(0, at)}<script>${script}</script>${html.slice(at)}`;
}

/** The document for the `srcdoc` of a frame, whose `sandbox` has to be `"allow-scripts"` and more. */
export function sandboxPage(html: string, options: SandboxPageOptions = {}): string {
  const { allow = usual, title = "" } = options;
  const page = allow.includes("scripts")
    ? withScript(
        html,
        (allow.includes("popups") ? 'document.documentElement.dataset.popups="";' : "") + probe,
      )
    : html;
  return [
    // The page in it takes its base from here, which would else be the whole address of yours.
    `<!doctype html><meta charset=utf-8><base href="${BASE}">`,
    `<meta http-equiv="Content-Security-Policy" content="${inAttribute(sandboxPolicy(options))}">`,
    // Chromium scrolls your page too when one in a frame calls scrollIntoView, but not past what is fixed.
    "<style>iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style>",
    `<script>${relay}</script>`,
    `<iframe title="${inAttribute(title)}" sandbox="${sandboxTokens(allow)}" referrerpolicy="no-referrer" srcdoc="${inAttribute(page)}"></iframe>`,
  ].join("");
}

const levels = ["log", "info", "warn", "error", "blocked"];
const isNumber = (value: unknown) => typeof value === "number";

/** A line as it should be, whatever a page has made of it. */
function lineOf(value: unknown): SandboxPageLine[] {
  const { level, text, line, column } = (value ?? {}) as Record<string, unknown>;
  if (typeof text !== "string" || !levels.includes(level as string)) return [];
  return [
    {
      level: level as SandboxPageLine["level"],
      text: text.slice(0, LONGEST + 1),
      ...(isNumber(line) && { line: line as number }),
      ...(isNumber(column) && { column: column as number }),
    },
  ];
}

/** Reads the data of a `message` event that has come from the frame. Look at its `source` first. */
export function sandboxNews(data: unknown): SandboxNews | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const { [MARK]: kind, lines, data: own } = data as Record<string, unknown>;
  if (kind === "ready" || kind === "left") return { kind };
  if (kind === "message") return { kind, data: own };
  if (kind === "lines" && Array.isArray(lines))
    return { kind, lines: lines.slice(-MOST).flatMap(lineOf) };
  return undefined;
}
