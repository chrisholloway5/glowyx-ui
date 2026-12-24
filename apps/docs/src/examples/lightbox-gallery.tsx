import { Image, Lightbox, type LightboxItem, LightboxTrigger } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files: src: "/coast/lighthouse.jpg". */
const draw = (shapes: string, width = 1500, height = 1000) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${shapes}</svg>`,
  )}`;

const photos: LightboxItem[] = [
  {
    src: draw(
      '<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#2c4a7c"/><stop offset="1" stop-color="#f4c39d"/></linearGradient></defs><path fill="url(#s)" d="M0 0h1500v720H0z"/><circle cx="430" cy="610" r="70" fill="#fff0cd"/><path fill="#3a5985" d="M0 680h1500v320H0z"/><path fill="#f1bf98" opacity=".5" d="M340 712h180v10H340zM300 748h260v10H300zM370 786h120v10H370z"/><path fill="#1f2f4b" d="M820 1000c30-150 190-230 380-228 140 2 240 40 300 90v138z"/><path fill="#f8f2e8" d="M1112 780l26-370h110l26 370z"/><path fill="#c4483d" d="M1127 570h132l6 84h-144z"/><path fill="#1f2f4b" d="M1118 392h150v22h-150zM1148 330h90v62h-90zM1140 330l53-46 53 46z"/><path fill="#ffe7a3" d="M1162 344h62v40h-62z"/><path fill="#ffe7a3" opacity=".25" d="M1162 364L480 220v210z"/>',
    ),
    alt: "A lighthouse with a red band at sunset",
    width: 1500,
    height: 1000,
    caption: "The light at Saltmere is switched on half an hour before sunset.",
  },
  {
    src: draw(
      '<path fill="#cfe2f6" d="M0 0h1500v1000H0z"/><circle cx="1180" cy="220" r="80" fill="#fff6d8"/><path fill="#5c86bd" d="M0 640h1500v360H0z"/><path fill="#fbf8f1" d="M760 130c190 150 250 280 260 420H760z"/><path fill="#e2674a" d="M728 200c-50 150-130 260-240 350h240z"/><path fill="#24365a" d="M430 590h660l-90 130H520z"/><path fill="#86a9d3" d="M300 760h420v14H300zM840 810h360v14H840zM460 880h260v14H460z"/>',
    ),
    alt: "A sailing boat with one red sail",
    width: 1500,
    height: 1000,
    caption: "Second boat round the buoy, and the only one with a red sail.",
  },
  {
    src: draw(
      '<path fill="#16203f" d="M0 0h1000v1400H0z"/><circle cx="690" cy="300" r="110" fill="#f6f0dc"/><g fill="#f6f0dc"><circle cx="180" cy="180" r="5"/><circle cx="330" cy="360" r="4"/><circle cx="480" cy="120" r="5"/><circle cx="880" cy="560" r="4"/><circle cx="120" cy="540" r="5"/></g><path fill="#2f4273" d="M0 900l260-330 200 240 190-300 350 470v420H0z"/><path fill="#0c142c" d="M0 1130l330-190 280 170 390-210v500H0z"/><path fill="#ffd98a" d="M430 1120h40v46h-40zM500 1120h40v46h-40z"/>',
      1000,
      1400,
    ),
    alt: "A full moon over the cliffs",
    width: 1000,
    height: 1400,
  },
  {
    src: draw(
      '<path fill="#f7dfc4" d="M0 0h1500v1000H0z"/><path fill="#e8b78e" d="M0 560c300-90 620-60 900 0s420 60 600 10v430H0z"/><path fill="#d99667" d="M0 740c380-120 700 20 1000-20 220-30 360-90 500-80v360H0z"/><path fill="none" stroke="#6c8a4e" stroke-width="12" stroke-linecap="round" d="M300 760c-10-120-60-200-110-240M310 760c0-140 20-230 70-290M322 760c30-110 90-170 150-190M1120 720c-10-90-40-150-80-180M1130 720c10-100 40-170 80-200"/>',
    ),
    alt: "Grass on the dunes",
    width: 1500,
    height: 1000,
    caption: "Please keep to the path: the grass holds the sand.",
  },
  {
    src: draw(
      '<path fill="#e9f1ee" d="M0 0h1500v1000H0z"/><path fill="#87b3ab" d="M0 620h1500v380H0z"/><path fill="#5d4a3f" d="M0 560h1050v44H0zM140 604h34v300h-34zM420 604h34v300h-34zM700 604h34v300h-34zM980 604h34v300h-34z"/><path fill="#c4483d" d="M740 380h230v180H740z"/><path fill="#3d302a" d="M710 390l145-110 145 110z"/><path fill="#fff3d0" d="M790 430h60v60h-60zM880 430h50v130h-50z"/>',
    ),
    alt: "A red hut at the end of a pier",
    width: 1500,
    height: 1000,
  },
  {
    src: draw(
      '<path fill="#f3efe6" d="M0 0h1500v1000H0z"/><ellipse cx="520" cy="620" rx="270" ry="180" fill="#8b9bab"/><ellipse cx="960" cy="700" rx="230" ry="140" fill="#c8b6a0"/><ellipse cx="800" cy="420" rx="210" ry="130" fill="#5f6f7e"/><path fill="none" stroke="#f3efe6" stroke-width="16" d="M620 380c120-40 260-20 370 50M300 600c150-60 320-50 470 20"/><ellipse cx="1170" cy="470" rx="110" ry="70" fill="#d98b6a"/>',
    ),
    alt: "Four pebbles from the beach",
    width: 1500,
    height: 1000,
    caption: "The striped ones are said to bring luck.",
  },
];

export default function LightboxGallery() {
  return (
    <Lightbox items={photos} label="A weekend at Saltmere">
      <ul className="grid w-full max-w-xl grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map(({ src, alt }, index) => (
          <li key={alt}>
            <LightboxTrigger index={index}>
              <Image src={src} alt={alt} ratio="square" />
            </LightboxTrigger>
          </li>
        ))}
      </ul>
    </Lightbox>
  );
}
