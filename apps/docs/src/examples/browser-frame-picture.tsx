import { BrowserFrame, BrowserFrameScreen } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a screenshot: src="/reports.webp". */
const reports = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" font-family="system-ui,sans-serif"><path fill="#fbfbfe" d="M0 0h1280v720H0z"/><path fill="#f0f1f8" d="M0 0h240v720H0z"/><g fill="#5b6080" font-size="22"><text x="40" y="70" font-weight="700" fill="#22263f">Saltmere Ferries</text><rect x="24" y="106" width="192" height="48" rx="12" fill="#dfe2fb"/><text x="40" y="138" fill="#2b34a8">Crossings</text><text x="40" y="194">Tickets</text><text x="40" y="250">Boats</text><text x="40" y="306">Crew</text></g><text x="290" y="92" font-size="38" font-weight="700" fill="#22263f">Crossings this week</text><g fill="#fff" stroke="#e1e3ee" stroke-width="2"><rect x="290" y="130" width="296" height="124" rx="16"/><rect x="610" y="130" width="296" height="124" rx="16"/><rect x="930" y="130" width="296" height="124" rx="16"/><rect x="290" y="282" width="936" height="390" rx="16"/></g><g font-size="20" fill="#5b6080"><text x="316" y="172">Passengers</text><text x="636" y="172">On time</text><text x="956" y="172">Fullest boat</text></g><g font-size="40" font-weight="700" fill="#22263f"><text x="316" y="224">8,214</text><text x="636" y="224">96%</text><text x="956" y="224">Fri, 17:30</text></g><g fill="#4a56dc"><rect x="340" y="470" width="80" height="160" rx="10"/><rect x="468" y="430" width="80" height="200" rx="10"/><rect x="596" y="450" width="80" height="180" rx="10"/><rect x="724" y="410" width="80" height="220" rx="10"/><rect x="852" y="330" width="80" height="300" rx="10"/><rect x="980" y="350" width="80" height="280" rx="10"/><rect x="1108" y="400" width="80" height="230" rx="10"/></g></svg>',
)}`;

export default function BrowserFramePicture() {
  return (
    <BrowserFrame
      address="app.saltmere-ferries.example/crossings"
      label="The crossings of a ferry line for one week, in a browser"
      className="max-w-2xl"
    >
      <BrowserFrameScreen ratio={16 / 9}>
        {/* biome-ignore lint/performance/noImgElement: a framework's image component fits here too. */}
        <img src={reports} alt="" className="size-full object-cover object-top" />
      </BrowserFrameScreen>
    </BrowserFrame>
  );
}
