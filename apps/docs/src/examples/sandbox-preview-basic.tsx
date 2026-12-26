import { SandboxPreview } from "glowyx-ui";

const page = `<!doctype html>
<html lang="en">
  <style>
    body { display: grid; place-content: center; gap: 12px; height: 100vh; margin: 0; font: 16px system-ui; text-align: center }
    button { padding: 10px 18px; border: 0; border-radius: 8px; background: #1f5f4a; color: #fff; font: inherit }
  </style>
  <p>Glasses of water today: <b id="count">0</b></p>
  <button onclick="add()">One more</button>
  <script>
    let glasses = 0;
    function add() {
      glasses += 1;
      count.textContent = glasses;
      console.log("Glasses: " + glasses);
    }
  </script>
</html>`;

export default function SandboxPreviewBasic() {
  return <SandboxPreview title="Water counter" html={page} className="w-full max-w-2xl" />;
}
