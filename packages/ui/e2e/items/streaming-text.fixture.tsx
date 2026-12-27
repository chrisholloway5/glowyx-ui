import { StreamingText } from "glowyx-ui";
import { type ReactNode, useState } from "react";

/** One more piece with each press, and the end after the last. */
function Pieces({
  pieces,
  children,
}: {
  pieces: string[];
  children: (text: string, streaming: boolean) => ReactNode;
}) {
  const [count, setCount] = useState(1);
  return (
    <div style={{ width: 300, color: "rgb(200, 0, 0)", font: "20px/1.5 sans-serif" }}>
      {children(pieces.slice(0, count).join(""), count <= pieces.length)}
      <button type="button" onClick={() => setCount(count + 1)}>
        More
      </button>
    </div>
  );
}

export const Plain = () => (
  <Pieces pieces={["The ferry leaves", " at ten past eight.", "\n\nBe there early"]}>
    {(text, streaming) => <StreamingText fade text={text} streaming={streaming} />}
  </Pieces>
);

export const Arabic = () => (
  <Pieces pieces={["تغادر العبارة"]}>
    {(text, streaming) => <StreamingText caret="line" text={text} streaming={streaming} />}
  </Pieces>
);

/** Knows bold words and lists. */
const engine = (markdown: string) => {
  const words = (line: string) =>
    Object.entries(line.split("**")).map(([key, part]) =>
      Number(key) % 2 ? <strong key={key}>{part}</strong> : part,
    );
  if (!markdown.startsWith("- ")) return <p>{words(markdown)}</p>;
  return (
    <ul>
      {Object.entries(markdown.trim().split("\n")).map(([key, line]) => (
        <li key={key}>{words(line.slice(2))}</li>
      ))}
    </ul>
  );
};

export const Engine = () => (
  <Pieces pieces={["Bring **warm", " clothes**.", "\n\n- a hat\n- ", "gloves"]}>
    {(text, streaming) => (
      <StreamingText smooth={false} text={text} streaming={streaming} renderMarkdown={engine} />
    )}
  </Pieces>
);
