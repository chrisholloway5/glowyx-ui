import { VideoThumbnail } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/stills/wheel.jpg". */
const still = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><path fill="#cfdcea" d="M0 0h640v360H0z"/><ellipse cx="320" cy="270" rx="220" ry="36" fill="#5d6b80"/><ellipse cx="320" cy="258" rx="220" ry="36" fill="#8494ab"/><path fill="#b9774f" d="M250 256c-10-60 20-90 70-90s80 30 70 90c-30 14-110 14-140 0z"/></svg>',
)}`;

export default function Lesson() {
  return (
    <div className="w-full max-w-sm">
      <VideoThumbnail
        src={still}
        title="Centring on the wheel"
        href="#lesson"
        duration={968}
        progress={0.4}
      />
    </div>
  );
}
