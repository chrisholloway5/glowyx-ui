import { ImageMagnifier } from "glowyx-ui";

// Drawn here so that nothing has to be loaded. A shop has one photo for the page and a larger one.
const ticks = Array.from({ length: 60 }, (_, minute) => {
  const isHour = minute % 5 === 0;
  return `<path stroke="${isHour ? "#f0e2c0" : "#8fa3b5"}" stroke-width="${isHour ? 7 : 2}" d="M400 ${isHour ? 222 : 216}V${isHour ? 250 : 228}" transform="rotate(${minute * 6} 400 400)"/>`;
}).join("");
const watch = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" font-family="Georgia,serif" text-anchor="middle"><path fill="#eceae6" d="M0 0h800v800H0z"/><path fill="#8a5a3c" d="M300 0h200l14 230H286zM286 570h228L500 800H300z"/><path fill="none" stroke="#e8c79f" stroke-width="3" stroke-dasharray="11 7" d="M314 0l-10 220M486 0l10 220M304 580l10 220M496 580l-10 220"/><rect x="622" y="374" width="36" height="52" rx="8" fill="#b9bec4"/><path stroke="#80868d" stroke-width="3" d="M626 384h28M626 394h28M626 404h28M626 414h28"/><circle cx="400" cy="400" r="232" fill="#c9ced3"/><circle cx="400" cy="400" r="212" fill="#8d949b"/><circle cx="400" cy="400" r="200" fill="#1d3346"/>${ticks}<text x="400" y="318" font-size="22" fill="#f0e2c0" letter-spacing="4">HARBOUR</text><text x="400" y="338" font-size="9" fill="#8fa3b5" letter-spacing="2">AUTOMATIC</text><circle cx="400" cy="492" r="46" fill="#152636" stroke="#8fa3b5" stroke-width="2"/><g font-size="11" fill="#8fa3b5"><text x="400" y="464">60</text><text x="400" y="530">30</text><text x="433" y="496">15</text><text x="367" y="496">45</text></g><path stroke="#e0784e" stroke-width="3" stroke-linecap="round" d="M400 492l24-24"/><path stroke="#f0e2c0" stroke-width="12" stroke-linecap="round" d="M400 400l-78-52"/><path stroke="#f0e2c0" stroke-width="8" stroke-linecap="round" d="M400 400l96-108"/><circle cx="400" cy="400" r="12" fill="#e0784e"/><text x="400" y="592" font-size="7" fill="#8fa3b5" letter-spacing="1">WATER RESISTANT 100 M</text></svg>`,
)}`;

export default function ImageMagnifierBeside() {
  return (
    <div className="flex w-full max-w-3xl flex-wrap items-start gap-4">
      <ImageMagnifier
        view="beside"
        zoom={3}
        src={watch}
        alt="A wristwatch with a dark blue dial on a brown leather strap"
        width={320}
        height={320}
      />
      <div className="min-w-0 flex-[1_1_14rem] space-y-2">
        <h3 className="font-semibold text-lg">Harbour, 39 mm</h3>
        <p className="text-muted-foreground text-sm">
          A blue dial with a small seconds hand at six, and a strap that is sewn by hand. Rest on
          the picture to read the smallest line.
        </p>
      </div>
    </div>
  );
}
