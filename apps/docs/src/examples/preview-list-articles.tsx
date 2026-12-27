import { PreviewList, PreviewListItem } from "glowyx-ui";

// Drawings in the page's own code, so that nothing has to be loaded here. Yours are addresses.
const drawing = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><path fill="${ground}" d="M0 0h400v300H0z"/>${shapes}</svg>`)}`;

const articles = [
  {
    title: "What a tide mill can still do",
    time: "4 minutes",
    picture: drawing(
      "#d5e3da",
      '<path fill="#7f9db5" d="M0 210h400v90H0z"/><path fill="#f4efe6" d="M70 90h200v120H70z"/><path fill="#b4532f" d="M60 74h220v18H60z"/><path fill="#2e4557" d="M90 112h26v98H90zM132 112h26v98h-26zM174 112h26v98h-26zM216 112h26v98h-26z"/><path fill="#fff" opacity=".5" d="M70 226h200v6H70zM110 246h150v5H110z"/>',
    ),
  },
  {
    title: "The women who drew the coast",
    time: "11 minutes",
    picture: drawing(
      "#bcdcf0",
      '<path fill="#3f86a6" d="M0 170h400v130H0z"/><path fill="#6d9a5b" d="M0 120q90-30 160 10t60 80q-10 60-60 90H0z"/><path fill="#e9dfc6" d="M160 130q60 30 60 80-10 60-60 90h26q50-36 54-92-6-54-80-78z"/><path fill="#fff" d="M52 66h20v62H52z"/><path fill="#d1495b" d="M48 54h28v14H48zM52 88h20v12H52z"/>',
    ),
  },
  {
    title: "Why the night train came back",
    time: "7 minutes",
    picture: drawing(
      "#f1d6bd",
      '<circle cx="300" cy="90" r="34" fill="#fff3e0"/><path fill="#8a6f8f" d="M0 180q120-60 220-20t180-30v170H0z"/><path fill="none" stroke="#3a2e4a" stroke-width="7" d="M0 190h400M90 90v150M310 90v150M0 170q60-10 90-80 110 170 220 0 30 70 90 80"/><path fill="#5b4a70" d="M0 236h400v64H0z"/>',
    ),
  },
  {
    title: "A note on our prices",
    time: "1 minute",
  },
];

/** As narrow as on a phone, where every row has its picture small at its end. */
export default function PreviewListArticles() {
  return (
    <PreviewList aria-label="Articles" className="max-w-sm">
      {articles.map(({ title, time, picture }) => (
        <PreviewListItem
          key={title}
          href={`#${title.toLowerCase().replaceAll(" ", "-")}`}
          // biome-ignore lint/performance/noImgElement: a framework's image component fits here too.
          preview={picture && <img src={picture} alt="" />}
        >
          <span className="w-full">{title}</span>
          <span className="text-muted-foreground text-sm">{time}</span>
        </PreviewListItem>
      ))}
    </PreviewList>
  );
}
