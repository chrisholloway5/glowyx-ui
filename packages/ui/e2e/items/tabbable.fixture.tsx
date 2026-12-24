import { isFocusable, tabbableIn } from "glowyx-ui";

/** One of everything Tab might stop at, or wrongly be thought to. */
const controls = `
  <a id="link" href="#x">Link</a> <a id="no-address">Not a link</a>
  <button id="button">Button</button> <button id="disabled" disabled>Disabled</button>
  <input id="input" aria-label="Input"> <input type="hidden" id="hidden-input">
  <select id="select" aria-label="Select"><option>One</option></select>
  <textarea id="textarea" aria-label="Text"></textarea>
  <div id="script-only" tabindex="-1">By script only</div>
  <div id="box" tabindex="0">Box</div>
  <div id="editor" contenteditable="true" role="textbox" aria-label="Editor">
    Words <a id="link-in-editor" href="#x">and a link</a>
  </div>
  <div id="inherits" contenteditable="inherit">Not an editor</div>
  <iframe id="frame" title="Frame" srcdoc="<p>Nothing to press</p>" height="40"></iframe>
  <div inert><button id="inert">Inert</button></div>
  <div hidden><button id="hidden">Hidden</button></div>
  <div hidden="until-found"><button id="until-found">Found by search</button></div>
  <div style="visibility: hidden">
    <button id="invisible">Invisible</button>
    <button id="shown" style="visibility: visible">Shown again</button>
  </div>
  <div style="opacity: 0"><button id="transparent">Transparent</button></div>
  <div style="display: contents"><button id="in-contents">In a box without a box</button></div>
  <div popover><button id="in-popover">In a closed popover</button></div>
  <fieldset disabled>
    <legend><input id="first-legend" type="checkbox" aria-label="First"></legend>
    <legend><input id="second-legend" type="checkbox" aria-label="Second"></legend>
    <input id="in-fieldset" aria-label="In a disabled fieldset">
  </fieldset>
  <details><summary id="closed">Closed</summary><button id="in-closed">In</button></details>
  <details open><summary id="open">Open</summary><button id="in-open">In</button></details>
  <input type="radio" name="size" id="small" aria-label="Small">
  <input type="radio" name="size" id="medium" aria-label="Medium" checked>
  <input type="radio" name="colour" id="red" aria-label="Red" disabled>
  <input type="radio" name="colour" id="green" aria-label="Green">
  <input type="radio" name="colour" id="blue" aria-label="Blue">
  <input type="radio" name="gone" id="chosen-gone" aria-label="Sold out" checked disabled>
  <input type="radio" name="gone" id="left" aria-label="Left">
  <input type="radio" name="gone" id="also-left" aria-label="Also left">
  <div id="host"><button id="slotted">Slotted</button><button slot="none" id="lost">Lost</button></div>
  <div id="handing-on"></div>
  <div id="passed-by" tabindex="-1"></div>
  <button id="last">Last</button>
`;

/** A positive tabindex has the first word on the whole page, so these are tried by themselves. */
const ordered = `
  <button id="third">Third</button><button id="second" tabindex="2">Second</button>
  <button id="first" tabindex="1">First</button>
`;

const root = document.getElementById("root") as HTMLElement;
root.innerHTML = `<section id="controls">${controls}</section><section id="ordered" hidden>${ordered}</section>`;

const shadow = (id: string, options?: Partial<ShadowRootInit>) =>
  (document.getElementById(id) as HTMLElement).attachShadow({ mode: "open", ...options });
shadow("host").innerHTML =
  '<button id="later" tabindex="2">Later</button><button id="sooner" tabindex="1">Sooner</button><slot></slot>';
shadow("handing-on", { delegatesFocus: true }).innerHTML =
  '<input id="handed" aria-label="Handed">';
shadow("passed-by").innerHTML = '<button id="unreached">Unreached</button>';

Object.assign(window, { isFocusable, tabbableIn });
