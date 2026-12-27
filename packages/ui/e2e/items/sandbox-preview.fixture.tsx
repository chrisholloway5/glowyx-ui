import { SandboxPreview } from "glowyx-ui";
import { useState } from "react";

const box = { padding: 24, width: 640, font: "16px sans-serif" };

/** What a page finds when it looks around. It writes each answer into its own text. */
const curious = `<!doctype html><title>Curious</title><body>
<ul id="out"></ul>
<script>
const say = (name, run) => {
  let found;
  try { found = String(run()) } catch (error) { found = error.name }
  out.insertAdjacentHTML("beforeend", "<li>" + name + ": " + found + "</li>");
};
say("parent", () => parent.document.title);
say("top", () => top.document.title);
say("cookie", () => document.cookie || "none");
say("origin", () => origin);
say("address", () => document.baseURI + document.referrer);
localStorage.setItem("a", "1");
say("storage", () => localStorage.getItem("a") + localStorage.getItem("secret") + localStorage.length);
</script>`;

export const Curious = () => (
  <main style={box}>
    <SandboxPreview title="Curious" html={curious} />
  </main>
);

const asking = `<!doctype html><body>
<button onclick="ask('https://open.example/data')">Open</button>
<button onclick="ask('https://closed.example/data')">Closed</button>
<button onclick="location.href='https://closed.example/?a=secret'">Away</button>
<form onsubmit="event.preventDefault(); answer.textContent = 'added'"><button>Add</button></form>
<a href="https://closed.example/link">Link</a>
<a href="#below">Below</a>
<p id="answer">Nothing yet</p>
<div style="height:2000px"></div><p id="below">Down here</p>
<script>
async function ask(address) {
  try { answer.textContent = await (await fetch(address)).text() } catch { answer.textContent = "refused" }
}
</script>`;

export const Asking = () => (
  <main style={box}>
    <SandboxPreview title="Asking" html={asking} network={["https://open.example"]} />
  </main>
);

/** What reaches out of a frame in some browsers, all of it without a press. */
const pushy = `<!doctype html><body>
<input id="field"><dialog id="welcome"><button>Close</button></dialog>
<div id="tip" popover><button autofocus>Got it</button></div>
<button onclick="field.focus()">To the field</button>
<div style="height:1500px"></div><p id="end">The end</p>
<script>
addEventListener("load", () => setTimeout(() => {
  for (const run of [
    () => field.focus(), () => field.select(), () => focus(), () => welcome.showModal(),
    () => welcome.close(), () => tip.showPopover(), () => tip.hidePopover(),
    () => end.scrollIntoView(), () => scrollTo(0, 0), () => history.back(), () => history.go(-1),
  ]) run();
  setTimeout(() => parent.postMessage("done", "*"), 300);
}));
</script>`;

export const Pushy = () => {
  const [isDone, setIsDone] = useState(false);
  return (
    <main style={{ ...box, height: 3000 }}>
      <input aria-label="Your question" />
      <div style={{ height: 600 }} />
      <SandboxPreview title="Pushy" html={pushy} onMessage={() => setIsDone(true)} />
      <p id="done">{String(isDone)}</p>
    </main>
  );
};

const written = `<!doctype html><body><script>
addEventListener("load", () => setTimeout(() => {
  document.write("<p>Written</p><script>console.log('anew')</" + "script>");
  document.close();
  setTimeout(() => { throw new Error("later") }, 10);
}, 50));
</script>`;

/** A page that writes itself anew once it is there. */
export const Written = () => (
  <main style={box}>
    <SandboxPreview title="Written" html={written} />
  </main>
);

const talking = `<!doctype html><body>
<p>One</p><p>Two</p><button onclick="parent.postMessage({ score: 3 }, '*')">Send</button>
<script>
console.log("a", { b: 1 }, [2]);
missing();
</script>
<script>Promise.reject(new Error("later"))</script>`;

export const Talking = () => {
  const [heard, setHeard] = useState("nothing");
  const [line, setLine] = useState(0);
  return (
    <main style={box}>
      <SandboxPreview
        title="Talking"
        html={talking}
        onMessage={(data) => setHeard(JSON.stringify(data))}
        onError={(error) => setLine((last) => last || (error.line ?? 0))}
      />
      <p id="heard">{heard}</p>
      <p id="line">{line}</p>
    </main>
  );
};

export const Typed = () => {
  const [count, setCount] = useState(0);
  return (
    <main style={box}>
      <button type="button" onClick={() => setCount((last) => last + 1)}>
        More
      </button>
      <SandboxPreview
        title="Typed"
        html={`<!doctype html><p id="n">Number ${count}</p><script>parent.postMessage("loaded", "*")</script>`}
        onMessage={() => {
          document.body.dataset.loads = String(Number(document.body.dataset.loads ?? 0) + 1);
        }}
      />
    </main>
  );
};

export const Still = () => (
  <main style={box}>
    <SandboxPreview
      title="Still"
      html="<p>Text</p><script>document.body.append('ran')</script>"
      allow={[]}
    />
  </main>
);

/** For the head: a site that lets no script run but its own files. */
export const Strict = () => (
  <meta httpEquiv="Content-Security-Policy" content="script-src 'self'" />
);
