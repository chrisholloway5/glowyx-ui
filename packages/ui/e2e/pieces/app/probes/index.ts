/** What the shared checks ask the page. main.tsx puts all of it on `window.probes`. */
export { axeProblems } from "./axe.ts";
export { frames, setMode, settle } from "./calm.ts";
export { cutOff, largeText, sideways } from "./fit.ts";
export { enter, focusStops, leave } from "./focus.ts";
export { strays } from "./marked.ts";
export { type Box, look, restless, running, watch, whose } from "./motion.ts";
export { type Graphic, graphics, hide } from "./paint.ts";
export { type Drawn, drawn, opener } from "./picture.ts";
