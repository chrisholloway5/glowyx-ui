import { PreviewList, PreviewListItem } from "glowyx-ui";

// Drawings in the page's own code, so that nothing has to be loaded here. Yours are addresses.
const drawing = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><path fill="${ground}" d="M0 0h400v300H0z"/>${shapes}</svg>`)}`;

const projects = [
  {
    name: "Harbour library",
    year: 2026,
    picture: drawing(
      "#c9dbe8",
      '<path fill="#7f9db5" d="M0 210h400v90H0z"/><path fill="#f4efe6" d="M70 90h200v120H70z"/><path fill="#b4532f" d="M60 74h220v18H60z"/><path fill="#2e4557" d="M90 112h26v98H90zM132 112h26v98h-26zM174 112h26v98h-26zM216 112h26v98h-26z"/><path fill="#fff" opacity=".5" d="M70 226h200v6H70zM110 246h150v5H110z"/>',
    ),
  },
  {
    name: "Footbridge over the Lune",
    year: 2025,
    picture: drawing(
      "#f1d6bd",
      '<circle cx="300" cy="90" r="34" fill="#fff3e0"/><path fill="#8a6f8f" d="M0 180q120-60 220-20t180-30v170H0z"/><path fill="none" stroke="#3a2e4a" stroke-width="7" d="M0 190h400M90 90v150M310 90v150M0 170q60-10 90-80 110 170 220 0 30 70 90 80"/><path fill="#5b4a70" d="M0 236h400v64H0z"/>',
    ),
  },
  {
    name: "A house for two painters",
    year: 2025,
    picture: drawing(
      "#dfe8d6",
      '<path fill="#93ad7c" d="M0 200q200-50 400 0v100H0z"/><path fill="#fbfaf5" d="M120 120h180v100H120z"/><path fill="#3d4b36" d="M104 124l106-66 106 66z"/><path fill="#e9b44c" d="M146 146h40v34h-40zM234 146h40v34h-40z"/><path fill="#6a7d5a" d="M196 160h28v60h-28z"/>',
    ),
  },
  {
    name: "Old Tram Depot theatre",
    year: 2024,
    picture: drawing(
      "#3b1f3f",
      '<path fill="#a8324a" d="M0 0h96q-8 150-60 300H0zM400 0h-96q8 150 60 300h36z"/><path fill="#f6c667" opacity=".35" d="M190 0h20l90 230H100z"/><ellipse cx="200" cy="232" rx="104" ry="18" fill="#f6c667" opacity=".7"/><path fill="#1d0f20" d="M188 150h24v80h-24z"/><circle cx="200" cy="138" r="13" fill="#1d0f20"/>',
    ),
  },
  {
    name: "Saltmere baths",
    year: 2022,
    picture: drawing(
      "#bfe3e6",
      '<path fill="#f7f3ea" d="M0 60h400v60H0z"/><path fill="#2a8fa3" d="M40 130h320l40 170H0z"/><path stroke="#d8f3f4" stroke-width="5" d="M120 130 84 300M200 130v170M280 130l36 170"/><path fill="#e2703a" d="M60 76h26v44H60zM110 76h26v44h-26zM160 76h26v44h-26z"/>',
    ),
  },
];

export default function PreviewListProjects() {
  return (
    <PreviewList aria-label="Projects" size="lg">
      {projects.map(({ name, year, picture }) => (
        <PreviewListItem
          key={name}
          href={`#${name.toLowerCase().replaceAll(" ", "-")}`}
          // biome-ignore lint/performance/noImgElement: a framework's image component fits here too.
          preview={<img src={picture} alt="" />}
        >
          {name}
          <span className="font-normal text-base text-muted-foreground tracking-normal">
            {year}
          </span>
        </PreviewListItem>
      ))}
    </PreviewList>
  );
}
