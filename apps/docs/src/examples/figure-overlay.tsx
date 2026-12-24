import { Figure, FigureCaption, FigureCredit, Image } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/glacier.jpg". */
const glacier = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1260" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#b9d3ee"/><stop offset="1" stop-color="#fdf1e6"/></linearGradient></defs><path fill="url(#s)" d="M0 0h1260v540H0z"/><path fill="#8ea7c6" d="M0 300l160-150 110 90 170-190 190 210 120-90 180 150 140-110 190 130v200H0z"/><path fill="#fff" d="M440 50l-92 102 58-12 34 34 44-40 44 20zM160 150l-52 50 40-6 30 20 24-26zM930 170l-46 40 36-4 32 18z"/><path fill="#eaf3fb" d="M0 420c200-90 420-60 620-30s460 40 640-40v190H0z"/><path fill="#c6dcf0" d="M0 470c260-60 520 10 760 0s360-40 500-40v110H0z"/><path fill="#e2684a" d="M846 436h14v24h-14z"/><circle cx="853" cy="430" r="6" fill="#27375a"/></svg>',
)}`;

export default function FigureOverlay() {
  return (
    <Figure caption="overlay" className="max-w-3xl">
      <Image src={glacier} alt="A walker in red on a wide field of snow" ratio="wide" />
      <FigureCaption>
        The north ice field in April, when the crevasses are still closed.
        <FigureCredit>Photo: Jonas Reiter</FigureCredit>
      </FigureCaption>
    </Figure>
  );
}
