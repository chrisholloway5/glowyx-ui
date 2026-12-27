// Real pictures, which jsdom can neither read nor write.
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { type ShrunkImage, useShrinkImages } from "../../src/hooks/use-shrink-images.js";

const typeOf = (name: string) => `image/${name.split(".")[1]?.replace("jpg", "jpeg")}`;

/** Noise in the upper half, which is large as a file, and nothing in the lower one. */
async function draw(name: string, width: number, height: number): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("There is no canvas here.");
  const noise = pen.createImageData(width, height / 2);
  let seed = 1;
  for (let i = 0; i < noise.data.length; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise.data[i] = i % 4 === 3 ? 255 : seed >>> 24;
  }
  pen.putImageData(noise, 0, 0);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, typeOf(name), 1));
  return new File(blob ? [blob] : [], name, { type: typeOf(name) });
}

/** The size of a file's picture, and how clear its last pixel is. */
async function look({ file, original, changed, error }: ShrunkImage) {
  const row = { name: file.name, changed, broken: error !== undefined };
  if (error) return { ...row, size: "", smaller: false, clear: false };
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const pen = canvas.getContext("2d");
  pen?.drawImage(bitmap, 0, 0);
  const last = pen?.getImageData(bitmap.width - 1, bitmap.height - 1, 1, 1).data;
  return {
    ...row,
    size: `${bitmap.width}x${bitmap.height}`,
    smaller: file.size < original.size,
    clear: last?.[3] === 0,
  };
}

function Page() {
  const { shrink, done, total } = useShrinkImages({ maxSide: 600 });
  const [steps, setSteps] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const step = `${done}/${total}`;
  if (steps.at(-1) !== step) setSteps([...steps, step]);

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          const files = [
            await draw("wide.jpg", 1600, 800),
            await draw("tall.png", 500, 1000),
            await draw("small.jpg", 80, 40),
            new File(["no picture"], "broken.jpg", { type: "image/jpeg" }),
          ];
          const images = await shrink(files);
          setAnswer(JSON.stringify(await Promise.all(images.map(look))));
        }}
      >
        Shrink
      </button>
      <output>{answer}</output>
      <p>{steps.join(" ")}</p>
    </>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
}
