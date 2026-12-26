import { PanZoom, PanZoomContent, PanZoomControls, PanZoomMinimap } from "glowyx-ui";

// Drawn here so that nothing has to be loaded. Yours is a scan, a satellite picture or a map.
const town = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="4800" height="3000"><defs><pattern id="h" width="400" height="300" patternUnits="userSpaceOnUse"><path fill="#efe7da" d="M0 0h400v300H0z"/><path fill="#fff" d="M0 0h400v26H0zM0 0h26v300H0zM206 0h18v150h-18zM26 150h374v14H26z"/><path fill="#d98f6c" d="M44 42h64v44H44zM240 42h52v90h-52zM44 182h110v52H44zM300 200h78v34h-78z"/><path fill="#c9785a" d="M44 64h64v22H44zM240 88h52v44h-52zM44 208h110v26H44z"/><path fill="#e3b68f" d="M124 42h66v28h-66zM310 42h70v46h-70zM174 182h54v96h-54zM248 246h60v36h-60z"/><path fill="#a9c79a" d="M44 100h146v36H44zM310 102h70v32h-70zM44 246h110v34H44z"/></pattern><pattern id="t" width="90" height="80" patternUnits="userSpaceOnUse"><path fill="#b9d6a5" d="M0 0h90v80H0z"/><circle cx="24" cy="26" r="15" fill="#7fae72"/><circle cx="68" cy="60" r="18" fill="#8dbb7d"/></pattern></defs><path fill="url(#h)" d="M0 0h4800v3000H0z"/><path fill="url(#t)" d="M2900 380q520-190 900 120t260 640q-330 260-820 60T2900 380zM420 1900q380-190 700 40t170 520q-420 220-760 30t-110-590z"/><path fill="none" stroke="#f6f1e7" stroke-width="330" d="M-100 900C900 500 1500 1300 2400 1500S4000 2300 4900 2100"/><path fill="none" stroke="#8fbfe0" stroke-width="250" d="M-100 900C900 500 1500 1300 2400 1500S4000 2300 4900 2100"/><path stroke="#fff" stroke-width="60" d="M1130 640l-190 560M2240 1240l-80 520M3420 1700l-150 500"/><circle cx="3420" cy="780" r="210" fill="#9fcbe8"/><ellipse cx="3950" cy="2600" rx="330" ry="210" fill="#c8ccd6"/><ellipse cx="3950" cy="2600" rx="230" ry="120" fill="#7fae72"/><path fill="#fdf6e3" d="M1500 2050h620v420h-620z"/><path fill="#8c7ae6" d="M1700 2150h220v200h-220z"/><path fill="#6a58c9" d="M1700 2250h220v100h-220z"/><circle cx="1810" cy="2250" r="52" fill="#f4c95d"/></svg>`,
)}`;

export default function PanZoomMinimapExample() {
  return (
    <PanZoom
      label="Map of the town"
      maxZoom={12}
      defaultView={{ x: 0.42, y: 0.68, zoom: 3 }}
      className="max-w-2xl"
    >
      <PanZoomContent width={4800} height={3000}>
        {/* biome-ignore lint/performance/noImgElement: a framework's image component fits here too. */}
        <img src={town} alt="A river with three bridges, a park with a lake and a stadium" />
      </PanZoomContent>
      <PanZoomControls />
      <PanZoomMinimap>
        {/* biome-ignore lint/performance/noImgElement: as above. */}
        <img src={town} alt="" />
      </PanZoomMinimap>
    </PanZoom>
  );
}
