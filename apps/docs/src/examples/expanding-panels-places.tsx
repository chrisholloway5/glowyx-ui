import { ExpandingPanel, ExpandingPanelContent, ExpandingPanels, Image } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/coast.jpg". */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">${shapes}</svg>`,
  )}`;

const places = [
  {
    id: "coast",
    title: "The coast",
    text: "Eleven coves, and a path that joins them all.",
    src: draw(
      '<path fill="#f3c9a2" d="M0 0h1200v900H0z"/><circle cx="640" cy="330" r="80" fill="#fff1cf"/><path fill="#4f7396" d="M0 430h1200v470H0z"/><path fill="#7d9db8" d="M420 480h440v10H420zM500 530h280v10H500zM560 580h160v10H560z"/><path fill="#26364f" d="M0 620c160-120 300-130 420-40 90 70 130 180 150 320H0zM1200 540c-140 10-230 90-290 200-30 60-40 110-40 160h330z"/>',
    ),
  },
  {
    id: "forest",
    title: "The forest",
    text: "Two hours of shade, with a spring half way.",
    src: draw(
      '<path fill="#cfe0d2" d="M0 0h1200v900H0z"/><path fill="#9dbfa4" d="M0 420l110-190 110 190 130-240 140 240 110-210 120 210 130-260 140 260 90-180 120 180v480H0z"/><path fill="#4d7d5b" d="M0 620l150-260 150 260 140-300 160 300 150-270 150 270 130-280 170 280v280H0z"/><path fill="#1f4230" d="M0 820l130-220 140 220 170-270 160 270 160-250 170 250 130-210 140 210v80H0z"/>',
    ),
  },
  {
    id: "lake",
    title: "The lake",
    text: "Boats for hire from the first of May.",
    src: draw(
      '<path fill="#bcd6ea" d="M0 0h1200v900H0z"/><path fill="#7c93b5" d="M0 460l240-270 190 200 210-280 260 320 120-120 180 150v90H0z"/><path fill="#fff" d="M640 110l-74 98 48 26 34-22 40 32 38-32z"/><path fill="#3c6a92" d="M0 500h1200v400H0z"/><path fill="#6c97bb" d="M180 600h380v10H180zM620 680h420v10H620zM320 770h260v10H320z"/><path fill="#7b352a" d="M560 560h190l-34 44H592z"/>',
    ),
  },
  {
    id: "dunes",
    title: "The dunes",
    text: "Go early: by noon the sand is hot.",
    src: draw(
      '<path fill="#f7dfc4" d="M0 0h1200v900H0z"/><circle cx="820" cy="210" r="70" fill="#fff6dc"/><path fill="#e8b78e" d="M0 480c260-110 520-60 720 10s340 50 480-10v420H0z"/><path fill="#d08d5f" d="M0 660c320-130 560 20 820-20 180-30 290-80 380-70v330H0z"/><path fill="#a9683f" d="M0 800c300-60 700-90 1200 10v90H0z"/>',
    ),
  },
  {
    id: "night",
    title: "The hills at night",
    text: "The hut keeps a light on for late walkers.",
    src: draw(
      '<path fill="#141d3b" d="M0 0h1200v900H0z"/><circle cx="600" cy="230" r="80" fill="#f6f0dc"/><g fill="#f6f0dc"><circle cx="150" cy="150" r="5"/><circle cx="330" cy="280" r="4"/><circle cx="900" cy="130" r="5"/><circle cx="1050" cy="310" r="4"/><circle cx="430" cy="90" r="4"/></g><path fill="#2b3d6e" d="M0 640l260-270 190 200 190-250 240 300 140-130 180 160v250H0z"/><path fill="#0b132b" d="M0 780l330-150 280 130 320-160 270 130v170H0z"/><path fill="#ffd98a" d="M560 720h34v40h-34zM620 720h34v40h-34z"/>',
    ),
  },
];

export default function ExpandingPanelsPlaces() {
  return (
    <div className="@container w-full">
      <ExpandingPanels label="Where to walk" className="h-[34rem] @min-[40rem]:h-96">
        {places.map(({ id, title, text, src }) => (
          <ExpandingPanel key={id} value={id} title={title} background={<Image src={src} alt="" />}>
            <ExpandingPanelContent>{text}</ExpandingPanelContent>
          </ExpandingPanel>
        ))}
      </ExpandingPanels>
    </div>
  );
}
