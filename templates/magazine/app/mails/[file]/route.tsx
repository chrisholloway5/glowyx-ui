import { type RenderedEmail, renderEmail } from "glowyx-ui";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { ConfirmMail, LetterMail } from "@/components/mails";
import { isSample, paper } from "@/content/paper";
import { read, sizeOfPicture } from "@/lib/files";
import { letters, picturesIn } from "@/lib/letters";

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

const mailOf = (name: string): ReactElement | null => {
  if (name === "confirm") return <ConfirmMail letters={["sunday", "kitchen"]} />;
  const letter = letters().find(({ number }) => name === `letter-${number}`);
  return letter ? <LetterMail letter={letter} /> : null;
};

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

const textOf = ({ html, text }: RenderedEmail, ending: string) => {
  if (ending === "txt") return text;
  // Varrowby has no site of its own, so its links and pictures are those of wherever this one stands.
  return isSample ? html.replaceAll(`"${paper.url}/`, '"/') : html;
};

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const [, name = "", ending = ""] = /^(.+)\.(\w+)$/.exec(file) ?? [];
  if (ending === "png") return pngOf(`${name}.svg`);
  const mail = mailOf(name);
  if (!mail) return new Response(null, { status: 404 });
  const sent = await renderEmail(mail);
  // Whatever a mail program would show wrongly stops the build, and not the reader.
  if (sent.problems.length > 0) throw new Error(`${file}: ${sent.problems.join("\n")}`);
  return new Response(textOf(sent, ending), {
    headers: {
      "Content-Type": `text/${ending === "txt" ? "plain" : "html"}; charset=utf-8`,
    },
  });
}
