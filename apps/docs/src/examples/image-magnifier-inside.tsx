import { ImageMagnifier } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. */
const print = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" font-family="Georgia,serif" text-anchor="middle"><path fill="#f6efdf" d="M0 0h900v1200H0z"/><path fill="none" stroke="#b9a784" stroke-width="3" d="M50 50h800v1100H50z"/><g fill="none" stroke="#4e6b3c" stroke-width="7" stroke-linecap="round"><path d="M450 980C440 800 470 640 450 440"/><path d="M452 820c-60-30-110-90-130-160M455 740c60-20 120-70 150-140M455 600c-40-20-80-60-95-105"/></g><g fill="#7d9f63" stroke="#4e6b3c" stroke-width="3"><path d="M322 660c-70-10-110-60-120-130 80 6 120 60 120 130zM605 600c10-80 60-120 140-130 0 80-60 130-140 130zM360 495c-60 0-100-40-115-100 70-6 115 40 115 100z"/></g><g stroke="#4e6b3c" stroke-width="1.5" fill="none"><path d="M322 660L212 540M300 636l-46 0M280 614l-8-46M605 600l128-118M634 573l54 4M660 549l2-52M360 495l-104-90M338 476l-44 2"/></g><g fill="#c9506a" stroke="#7c2338" stroke-width="3"><path d="M450 440c-90-20-130-90-110-170 70 10 110 70 110 170zM450 440c90-20 130-90 110-170-70 10-110 70-110 170zM450 440c-50-70-50-150 0-210 50 60 50 140 0 210z"/></g><g stroke="#7c2338" stroke-width="1.2" fill="none" opacity=".7"><path d="M450 430c-30-40-70-90-100-150M450 430c-16-50-40-100-70-146M450 430c30-40 70-90 100-150M450 430c16-50 40-100 70-146M450 430V240"/></g><g fill="#f0c04a"><circle cx="450" cy="430" r="13"/><circle cx="428" cy="440" r="8"/><circle cx="472" cy="440" r="8"/></g><text x="450" y="1060" font-size="34" fill="#3b3424">Garden study, no. 14</text><text x="450" y="1092" font-size="15" fill="#6b6047">Drawn in June, half of its natural size</text><g font-size="13" fill="#6b6047"><text x="180" y="520">fig. 1</text><text x="770" y="468">fig. 2</text><text x="600" y="256">fig. 3</text></g></svg>',
)}`;

export default function ImageMagnifierInside() {
  return (
    <ImageMagnifier
      view="inside"
      zoom={3}
      label="Magnify the print"
      src={print}
      alt="A botanical print of a red flower with three leaves, labelled fig. 1 to 3"
      ratio="portrait"
      className="max-w-xs"
    />
  );
}
