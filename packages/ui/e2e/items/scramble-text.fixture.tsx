import { ScrambleText } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

/** Lines that plain text breaks. Each stands above the same text as plain text. */
const lines = {
  japanese: "静けさの中から、はっきりとした信号が「届く」。ゆっくりと、確かに。",
  korean: "대한민국임시정부수립기념일행사장안내 신호가 도착합니다",
  address: "https://example.com/a/very/long/path?query=string",
  hyphens: "Out-of-the-ordinary, state-of-the-art",
  russian: "Социально-экономический обзор",
  polish: "Województwo Warszawsko-Świętokrzyskie",
  greek: "Ελληνο-γερμανική συνεργασία",
  arabic: "إِشَارَةٌ وَاضِحَةٌ مِنْ وَسَطِ الضَّجِيجِ",
  thai: "สัญญาณที่ชัดเจนจากความเงียบงันของคลื่นรบกวนมาถึงคุณแล้ววันนี้",
};

export function Headline() {
  return (
    <>
      <h1 style={{ margin: 16, fontSize: 40 }}>
        <ScrambleText>Clear signal, out of the static</ScrambleText> <i data-beside="">now</i>
      </h1>
      <p data-beside="">The next line</p>
    </>
  );
}

export function Status() {
  const [done, setDone] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setDone(true)}>
        Deploy
      </button>
      <p role="status">
        <ScrambleText>{done ? "Deployed" : "Building"}</ScrambleText>
      </p>
    </>
  );
}

/** A button with room round its label, and links that stand one below the other. */
export function Near() {
  return (
    <>
      <button type="button" style={{ padding: "20px 80px", fontSize: 24 }}>
        <ScrambleText trigger="hover">Contact us</ScrambleText>
      </button>
      <nav style={{ marginTop: 40, fontSize: 24 }}>
        <a href="#work" style={{ display: "block" }}>
          <ScrambleText trigger="both">Work</ScrambleText>
        </a>
        <a href="#notes" style={{ display: "block" }}>
          <ScrambleText trigger="hover">Notes</ScrambleText>
        </a>
      </nav>
    </>
  );
}

/** Waits for ten seconds, so a test can take hold of each letter before it starts. */
export function Held() {
  return (
    <button type="button" style={{ padding: 20, fontSize: 24 }}>
      <ScrambleText trigger="hover" delay={10}>
        Contact us
      </ScrambleText>
    </button>
  );
}

export function Below() {
  return (
    <div style={{ paddingTop: "150vh", paddingBottom: "150vh" }}>
      <Headline />
      <ScrambleText>{lines.thai}</ScrambleText>
    </div>
  );
}

// The mark at the end goes to the wrong side when the direction is wrong.
const arabic = "وصلنا 12,480.50 طلبا اليوم!";

export function Arabic() {
  return (
    <div dir="rtl" lang="ar" style={{ fontSize: 40 }}>
      <p>
        <ScrambleText>{arabic}</ScrambleText>
      </p>
      <p data-plain="">{arabic}</p>
    </div>
  );
}

/** Large type that ends at the margin of a phone. */
export function Edge() {
  return (
    <p style={{ width: "max-content", margin: "16px 16px 16px auto", fontSize: 64 }}>
      <ScrambleText>static</ScrambleText>
    </p>
  );
}

function Pairs({ texts, style }: { texts: string[]; style?: CSSProperties }) {
  return texts.map((text) => (
    <div key={text} style={{ margin: 16, fontSize: 32, ...style }}>
      <p style={{ margin: 0 }}>
        <ScrambleText>{text}</ScrambleText>
      </p>
      <p data-plain="" style={{ margin: 0 }}>
        {text}
      </p>
    </div>
  ));
}

export function Unspaced() {
  const { japanese, korean, address, hyphens } = lines;
  return <Pairs texts={[japanese, korean, address, hyphens]} style={{ fontFamily: "monospace" }} />;
}

/** Words that fit a phone only when a line breaks after their hyphen. */
export function Hyphens() {
  return <Pairs texts={[lines.russian, lines.polish, lines.greek]} style={{ fontSize: 32 }} />;
}

/** Words with many marks above and below, up to the margins of a page that runs the other way. */
export function RightToLeft() {
  return <Pairs texts={[lines.arabic]} style={{ direction: "rtl", margin: 0 }} />;
}

/** A page that says where its lines break: at spaces alone, or nowhere. */
export function Kept() {
  return (
    <>
      <Pairs texts={["신호가 도착합니다 천천히"]} style={{ wordBreak: "keep-all" }} />
      <Pairs texts={["신호가 도착합니다 천천히", lines.russian]} style={{ whiteSpace: "nowrap" }} />
    </>
  );
}

/** Two directions on a page that runs left to right, and both of them in one line. */
export function BothWays() {
  const texts = [
    "אות ברור מתוך הרעש 2026",
    "وصلنا 12,480.50 طلبا",
    "Glowyx מגיע עכשיו",
    "אות ברור clear signal",
  ];
  return <Pairs texts={texts} />;
}

export function Thai() {
  return <Pairs texts={[lines.thai]} />;
}
