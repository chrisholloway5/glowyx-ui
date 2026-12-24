import { VideoThumbnail } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files. */
const still = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><path fill="${ground}" d="M0 0h640v360H0z"/>${shapes}</svg>`,
  )}`;

const lessons = [
  {
    title: "Choosing a clay",
    length: 412,
    progress: 1,
    src: still(
      "#e9d8c4",
      '<path fill="#b9774f" d="M90 250c0-90 60-130 130-130s120 50 120 130z"/><path fill="#8f8a86" d="M330 250c0-60 40-96 96-96s100 40 100 96z"/><path fill="#c9ae91" d="M0 250h640v110H0z"/>',
    ),
  },
  {
    title: "Centring on the wheel",
    length: 968,
    progress: 0.4,
    src: still(
      "#cfdcea",
      '<ellipse cx="320" cy="270" rx="220" ry="36" fill="#5d6b80"/><ellipse cx="320" cy="258" rx="220" ry="36" fill="#8494ab"/><path fill="#b9774f" d="M250 256c-10-60 20-90 70-90s80 30 70 90c-30 14-110 14-140 0z"/>',
    ),
  },
  {
    title: "Pulling up the walls",
    length: 1247,
    src: still(
      "#e4e0f2",
      '<ellipse cx="320" cy="290" rx="210" ry="32" fill="#6c6490"/><path fill="#b9774f" d="M236 280c-30-80-10-130-16-170h200c-6 40 14 90-16 170-40 16-128 16-168 0z"/><ellipse cx="320" cy="110" rx="100" ry="18" fill="#7f4d31"/>',
    ),
  },
  {
    title: "The first glaze, from mixing it to opening the kiln",
    length: 3905,
    isNew: true,
    src: still(
      "#d9e8df",
      '<path fill="#3f7a86" d="M220 110h200l-24 180H244z"/><path fill="#8fc0b6" d="M220 110h200l-8 62c-30 26-46-10-76 10s-64 20-104-6z"/><path fill="#b7cfc0" d="M0 290h640v70H0z"/>',
    ),
  },
];

export default function VideoThumbnailGrid() {
  return (
    <ul className="grid w-full max-w-2xl gap-x-4 gap-y-6 sm:grid-cols-2">
      {lessons.map(({ title, length, progress, isNew, src }) => (
        <li key={title} className="flex min-w-0 flex-col gap-2">
          <VideoThumbnail
            src={src}
            title={title}
            href="#lesson"
            duration={length}
            progress={progress}
            status={isNew ? "new" : "none"}
          />
          <p className="font-medium text-sm">{title}</p>
        </li>
      ))}
    </ul>
  );
}
