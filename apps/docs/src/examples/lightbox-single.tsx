import { Image, Lightbox, LightboxContent, LightboxTrigger } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src: "/harbour-map.png". */
const plan = {
  src: `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1500"><path fill="#eef3ee" d="M0 0h2400v1500H0z"/><path fill="#a9cbe0" d="M0 900c400-80 700 60 1000-20s500-260 900-240 360 60 500 40v820H0z"/><g fill="none" stroke="#fff" stroke-width="36" stroke-linecap="round"><path d="M80 260h2240M420 60v700M1180 60v720M1860 60v500M420 560h760M1180 480h680"/></g><g fill="#d8c9b4"><path d="M500 320h200v160H500zM760 320h340v160H760zM500 620h280v110H500zM1260 320h240v100h-240zM1580 320h200v100h-200zM1260 550h330v110h-330zM1960 330h260v170h-260zM140 330h200v300H140z"/></g><path fill="#b9d6ad" d="M840 610h260v130H840zM1960 90h300v110h-300z"/><path fill="#6b5a4c" d="M980 850h50v420h-50zM980 1220h330v50H980zM1700 640h46v360h-46z"/><g font-family="sans-serif" fill="#33413c"><g font-size="30"><text x="548" y="410">School</text><text x="862" y="410">Fish market</text><text x="560" y="686">Boat yard</text><text x="1306" y="380">Bakery</text><text x="1320" y="616">Sail loft</text><text x="2010" y="425">Station</text><text x="905" y="686">Green</text></g><g font-size="22"><text x="1050" y="1200">Harbour office</text><text x="1766" y="960">Ferry, every hour</text><text x="1200" y="245">Quay Road</text></g></g><g fill="#c4483d"><circle cx="1290" cy="1190" r="14"/><circle cx="1724" cy="1020" r="14"/></g></svg>',
  )}`,
  alt: "A map of the harbour with the school, the fish market and the ferry",
  width: 2400,
  height: 1500,
  caption: "Harbour and old town. The red dots are the landing stages.",
};

export default function LightboxSingle() {
  return (
    <article className="max-w-prose space-y-4 text-sm leading-relaxed">
      <p>
        The ferry leaves from the eastern landing stage. From the station it is ten minutes on foot,
        past the bakery and down Quay Road.
      </p>
      <Lightbox items={[plan]} label="Map of the harbour">
        <LightboxTrigger index={0}>
          <Image src={plan.src} alt={plan.alt} ratio={16 / 10} frame="line" />
        </LightboxTrigger>
        <LightboxContent backdrop="theme" />
      </Lightbox>
      <p>Tickets are sold on board. Bicycles travel free outside the summer holidays.</p>
    </article>
  );
}
