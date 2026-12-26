import { ImageResponse } from "next/og";
import { isSample, paper } from "@/content/paper";
import { read, sizeOfPicture } from "@/lib/files";
import { letters, picturesIn } from "@/lib/letters";
import { confirmMail, letterMail } from "@/lib/mails";

/*
 * The mails as files: letter-41.html and letter-41.txt for whatever sends your letters, confirm.html and
 * confirm.txt for your server, and the drawings of the letters as PNG.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

const drawings = () =>
  letters()
    .flatMap(({ blocks }) => picturesIn(blocks))
    .filter((name) => name.endsWith(".svg"));

export const generateStaticParams = () => [
  ...["confirm", ...letters().map(({ number }) => `letter-${number}`)].flatMap((name) => [
    { file: `${name}.html` },
    { file: `${name}.txt` },
  ]),
  ...[...new Set(drawings())].map((name) => ({ file: name.replace(/svg$/, "png") })),
];

/** The middle of a drawing, three wide and two high, twice as large as a letter shows it. */
function pngOf(name: string) {
  const [width, height] = [1088, 726];
  const size = sizeOfPicture(name);
  const scale = Math.max(width / size.width, height / size.height);
  const [w, h] = [Math.round(size.width * scale), Math.round(size.height * scale)];
  return new ImageResponse(
    <div style={{ display: "flex", width, height, overflow: "hidden" }}>
      {/* biome-ignore lint/performance/noImgElement: it is drawn into a picture, and not into a page */}
      <img
        src={`data:image/svg+xml;base64,${Buffer.from(read(`public/pictures/${name}`)).toString("base64")}`}
        alt=""
        width={w}
        height={h}
        style={{ marginLeft: (width - w) / 2, marginTop: (height - h) / 2 }}
      />
    </div>,
    { width, height },
  );
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const [, name = "", ending = ""] = /^(.+)\.(\w+)$/.exec(file) ?? [];
  if (ending === "png") return pngOf(`${name}.svg`);
  const mail = await (name === "confirm"
    ? confirmMail(["sunday", "kitchen"])
    : letterMail(Number(name.replace("letter-", ""))));
  if (!mail) return new Response(null, { status: 404 });
  const isText = ending === "txt";
  // Varrowby has no site of its own, so its links and pictures are those of wherever this one stands.
  const html = isSample ? mail.html.replaceAll(`"${paper.url}/`, '"/') : mail.html;
  return new Response(isText ? mail.text : html, {
    headers: { "Content-Type": `text/${isText ? "plain" : "html"}; charset=utf-8` },
  });
}
