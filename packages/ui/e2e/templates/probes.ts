/** Puts what the shared checks ask a page on `window.probes`, as main.tsx does in the pieces' app. */
import * as probes from "../pieces/app/probes/index.ts";

window.probes = probes;
