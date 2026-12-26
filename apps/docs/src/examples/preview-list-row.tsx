import { PreviewList, PreviewListItem } from "glowyx-ui";

// Drawings in the page's own code, so that nothing has to be loaded here. Yours are addresses.
const drawing = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><path fill="${ground}" d="M0 0h400v300H0z"/>${shapes}</svg>`)}`;

const walks = [
  {
    name: "Lighthouse and back",
    length: "9 km",
    picture: drawing(
      "#bcdcf0",
      '<path fill="#3f86a6" d="M0 170h400v130H0z"/><path fill="#6d9a5b" d="M0 120q90-30 160 10t60 80q-10 60-60 90H0z"/><path fill="#e9dfc6" d="M160 130q60 30 60 80-10 60-60 90h26q50-36 54-92-6-54-80-78z"/><path fill="#fff" d="M52 66h20v62H52z"/><path fill="#d1495b" d="M48 54h28v14H48zM52 88h20v12H52z"/>',
    ),
  },
  {
    name: "Through the old wood",
    length: "6 km",
    picture: drawing(
      "#d9e6c9",
      '<path fill="#8aa86b" d="M0 220h400v80H0z"/><g fill="#3f6143"><path d="M60 60l46 160H14zM160 30l54 190H106zM330 50l50 170H280z"/><path fill="#567d52" d="M246 80l42 140h-84z"/></g><path fill="#c8b48a" d="M186 220h30l60 80h-110z"/>',
    ),
  },
  {
    name: "The standing stones",
    length: "14 km",
    picture: drawing(
      "#e9d3dc",
      '<path fill="#a77b9c" d="M0 170q110-70 210-20t190-24v174H0z"/><path fill="#7d5579" d="M0 226q160-50 400-6v80H0z"/><circle cx="90" cy="84" r="26" fill="#fff6e8"/><path fill="#5a4a55" d="M262 150h12v60h-12zM290 158h10v52h-10zM240 160h9v50h-9z"/>',
    ),
  },
];

export default function PreviewListRow() {
  return (
    <PreviewList aria-label="Walks" place="row" width={440} ratio={2}>
      {walks.map(({ name, length, picture }) => (
        <PreviewListItem
          key={name}
          href={`#${name.toLowerCase().replaceAll(" ", "-")}`}
          // biome-ignore lint/performance/noImgElement: a framework's image component fits here too.
          preview={<img src={picture} alt="" />}
        >
          {name}
          <span className="text-base text-muted-foreground">{length}</span>
        </PreviewListItem>
      ))}
    </PreviewList>
  );
}
