import { Image, Lightbox, LightboxContent, type LightboxItem, LightboxTrigger } from "glowyx-ui";
import type { ReactNode } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files. */
const draw = (shapes: string, width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shapes}</svg>`,
  )}`;

function About({ title, facts, children }: { title: string; facts: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="font-semibold text-lg leading-snug">{title}</h2>
      <p className="text-muted-foreground">{facts}</p>
      {children}
    </div>
  );
}

const paintings: LightboxItem[] = [
  {
    src: draw(
      '<path fill="#e8dcc6" d="M0 0h1200v1500H0z"/><path fill="#c9b594" d="M0 1040h1200v460H0z"/><path fill="#3f5f78" d="M450 640c-20 70-110 160-110 330 0 160 110 250 260 250s260-90 260-250c0-170-90-260-110-330z"/><path fill="#587c97" d="M470 600h260v56H470z"/><path fill="#7fa0b6" d="M430 860c-30 60-36 150-10 220 10 26 40 16 34-12-14-70-8-130 16-190 10-26-32-42-40-18z"/><g fill="none" stroke="#5c7448" stroke-width="16" stroke-linecap="round"><path d="M560 610c-30-140-110-220-200-270M600 610c0-170 0-280 20-390M640 610c30-150 110-220 220-250"/></g><g fill="#d9603f"><circle cx="350" cy="330" r="74"/><circle cx="622" cy="200" r="86"/><circle cx="876" cy="346" r="78"/></g><g fill="#f2c14e"><circle cx="350" cy="330" r="26"/><circle cx="622" cy="200" r="30"/><circle cx="876" cy="346" r="27"/></g>',
      1200,
      1500,
    ),
    alt: "Three red flowers in a blue jug",
    width: 1200,
    height: 1500,
    caption: (
      <About title="Jug with three flowers" facts="Oil on canvas, 80 × 100 cm">
        <p>
          The jug stood in the painter’s kitchen for twenty years and turns up in at least nine
          pictures. Here it is the calm in the middle: every stem leans away from it.
        </p>
        <p>
          Look at the light on its left side. It is a single stroke, laid on wet and never touched
          again.
        </p>
      </About>
    ),
  },
  {
    src: draw(
      '<path fill="#28406b" d="M0 0h1600v1100H0z"/><path fill="#d98f5c" d="M0 470h1600v170H0z"/><path fill="#f0bf82" d="M0 540h1600v60H0z"/><path fill="#1a2b4c" d="M0 620h1600v480H0z"/><path fill="#101b33" d="M180 620V400h120v-70h60v70h90v220zM560 620V450h180v170zM900 620V360l70-60 70 60v260zM1160 620V470h240v150z"/><g fill="#f7d58f"><path d="M220 450h30v36h-30zM330 450h30v36h-30zM620 500h30v36h-30zM950 420h36v44h-36zM1230 520h30v36h-30zM1320 520h30v36h-30z"/><path opacity=".45" d="M205 660h60v12h-60zM610 700h50v12h-50zM940 680h60v12h-60zM1220 720h160v12h-160zM930 780h80v12h-80z"/></g>',
      1600,
      1100,
    ),
    alt: "A town by the water after sunset, with lights in its windows",
    width: 1600,
    height: 1100,
    caption: (
      <About title="Quay, evening" facts="Oil on board, 64 × 44 cm">
        <p>
          Painted from a rowing boat in one sitting. Below the lamp on the far right there is a
          thumbprint in the paint.
        </p>
      </About>
    ),
  },
];

export default function LightboxCaptionsPanel() {
  return (
    <Lightbox items={paintings} label="Paintings">
      <ul className="grid w-full max-w-md grid-cols-2 gap-4">
        {paintings.map(({ src, alt }, index) => (
          <li key={alt}>
            <LightboxTrigger index={index}>
              <Image src={src} alt={alt} ratio={4 / 5} />
            </LightboxTrigger>
          </li>
        ))}
      </ul>
      <LightboxContent caption="panel" actions={["zoom", "fullscreen"]} />
    </Lightbox>
  );
}
