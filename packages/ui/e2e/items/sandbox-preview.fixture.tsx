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
