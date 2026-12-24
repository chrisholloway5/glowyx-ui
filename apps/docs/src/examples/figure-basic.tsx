import { Figure, FigureCaption, FigureCredit, Image } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/mill.jpg". */
const mill = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#7fa6cf"/><stop offset="1" stop-color="#f3e3cd"/></linearGradient></defs><path fill="url(#s)" d="M0 0h960v540H0z"/><path fill="#fff" opacity=".7" d="M120 130c10-34 60-40 82-14 30-14 66 4 64 34H104c-4-10 4-20 16-20zM660 90c8-24 44-28 60-10 22-10 48 4 46 24H648c-2-8 4-14 12-14z"/><path fill="#8fae6b" d="M0 400c180-40 420-30 560-6s280 20 400-4v150H0z"/><path fill="#c9b45c" d="M0 440c240-20 560 30 960-10v110H0z"/><path fill="#5b4636" d="M430 420l24-196h72l24 196z"/><path fill="#3e2f25" d="M446 226c4-34 24-50 44-50s40 16 44 50z"/><path fill="#f3e3cd" d="M478 360h24v60h-24zM480 280h20v26h-20z"/><path stroke="#3e2f25" stroke-width="7" stroke-linecap="round" d="M490 214L372 138M490 214l74-116M490 214l114 72M490 214l-72 118"/></svg>',
)}`;

export default function FigureBasic() {
  return (
    <Figure className="max-w-lg">
      <Image src={mill} alt="A brick windmill in a field of ripe wheat" ratio="video" />
      <FigureCaption>
        The mill at Ostrand ground its last corn in 1951. The sails still turn on the first Sunday
        of each month.
        <FigureCredit href="https://creativecommons.org/licenses/by/4.0/">
          Photo: Ida Holm, CC BY 4.0
        </FigureCredit>
      </FigureCaption>
    </Figure>
  );
}
