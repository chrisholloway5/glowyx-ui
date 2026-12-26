import { SandboxPreview } from "glowyx-ui";

const page = `<!doctype html>
<body style="font: 16px system-ui; padding: 24px">
<button onclick="ask()">Which version is the newest?</button>
<p role="status">npm: <span id="npm">not asked</span><br>elsewhere.example: <span id="other">not asked</span></p>
<script>
  async function ask() {
    npm.textContent = await version("https://registry.npmjs.org/glowyx-ui/latest");
    other.textContent = await version("https://elsewhere.example/latest");
  }
  async function version(address) {
    try {
      return (await (await fetch(address)).json()).version;
    } catch {
      return "no answer";
    }
  }
</script>`;

export default function SandboxPreviewAllowedOrigin() {
  return (
    <SandboxPreview
      title="Newest version"
      html={page}
      network={["https://registry.npmjs.org"]}
      className="w-full max-w-2xl"
    />
  );
}
