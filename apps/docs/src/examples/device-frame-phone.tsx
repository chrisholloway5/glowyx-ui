import { DeviceFrame, DeviceFrameScreen } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is a screenshot.
const tides = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" font-family="system-ui,sans-serif" fill="#fff">
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#312e81"/><stop offset=".55" stop-color="#6d5bd0"/><stop offset="1" stop-color="#e79a7a"/></linearGradient></defs>
<path fill="url(#s)" d="M0 0h390v844H0z"/><circle cx="292" cy="392" r="46" fill="#ffe2b8"/>
<text x="32" y="118" font-size="20" opacity=".85">Porthmere Beach</text>
<text x="30" y="196" font-size="68" font-weight="600">3.4 m</text>
<text x="32" y="234" font-size="20">High tide in 48 minutes</text>
<path fill="#4338a0" opacity=".75" d="M0 452c65-46 130-46 195 0s130 46 195 0v392H0z"/>
<path fill="#2a2470" d="M0 516c65-40 130-40 195 0s130 40 195 0v328H0z"/>
<g font-size="19"><text x="32" y="620">Low</text><text x="32" y="684">High</text><text x="32" y="748">Low</text>
<g opacity=".85"><text x="150" y="620">05:12</text><text x="150" y="684">11:26</text><text x="150" y="748">17:41</text></g>
<g text-anchor="end" font-weight="600"><text x="358" y="620">0.9 m</text><text x="358" y="684">3.5 m</text><text x="358" y="748">0.8 m</text></g></g>
<path stroke="#fff" opacity=".2" d="M32 644h326M32 708h326"/></svg>`,
)}`;

export default function DeviceFramePhone() {
  return (
    <DeviceFrame label="A tide app on a phone: high tide at Porthmere Beach in 48 minutes">
      <DeviceFrameScreen>
        {/* biome-ignore lint/performance/noImgElement: a framework's image component fits here too. */}
        <img src={tides} alt="" className="size-full object-cover" />
      </DeviceFrameScreen>
    </DeviceFrame>
  );
}
