import { SandboxPreview } from "glowyx-ui";

const page = `<!doctype html>
<style>body { margin: 0; overflow: hidden; background: #10222b }</style>
<canvas id="sky"></canvas>
<script>
  const pen = sky.getContext("2d");
  const stars = Array.from({ length: 120 }, () => [Math.random(), Math.random(), Math.random()]);
  function draw(time) {
    sky.width = innerWidth;
    sky.height = innerHeight;
    for (const [x, y, z] of stars) {
      pen.globalAlpha = 0.5 + Math.sin(time / 900 + z * 9) / 2;
      pen.fillStyle = "#ffe9b0";
      pen.fillRect(x * sky.width, y * sky.height, 1 + z * 2, 1 + z * 2);
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
</script>`;

export default function SandboxPreviewPressToRun() {
  return (
    <SandboxPreview
      title="Night sky"
      html={page}
      autoRun={false}
      defaultDevice="phone"
      className="h-[32rem] w-full max-w-2xl"
    />
  );
}
