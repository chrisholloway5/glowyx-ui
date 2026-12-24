import { BrowserFrame, BrowserFrameScreen } from "glowyx-ui";

/** A whole page in one address, so that nothing has to be loaded here. Yours is pageSrc="/prices". */
const page = `data:text/html,${encodeURIComponent(
  `<!doctype html><html lang="en"><title>Prices</title><style>
body{margin:0;padding:40px;font:20px/1.5 system-ui,sans-serif;background:#fbfbfe;color:#22263f}
h1{font-size:44px;line-height:1.1;margin:0 0 28px}
main{display:grid;gap:20px}
div{padding:28px;border-radius:20px;background:#e6e9fc}
b{display:block;font-size:34px}
@media(min-width:700px){main{grid-template-columns:1fr 1fr}}
@media(min-width:1100px){body{padding:64px}main{grid-template-columns:repeat(4,1fr)}}
</style><h1>One pool, four tickets</h1><main><div>Morning<b>4</b></div><div>Day<b>9</b></div><div>Ten days<b>70</b></div><div>Year<b>240</b></div></main></html>`,
)}`;

const widths = [
  { name: "Phone", width: 390, ratio: 9 / 16, className: "w-32" },
  { name: "Tablet", width: 768, ratio: 3 / 4, className: "w-44" },
  { name: "Desktop", width: 1280, ratio: 2, className: "w-96" },
];

export default function BrowserFrameWidths() {
  return (
    <div className="flex w-full flex-wrap items-end justify-center gap-6">
      {widths.map(({ name, width, ratio, className }) => (
        <div key={name} className={`flex max-w-full flex-col gap-2 ${className}`}>
          <BrowserFrame
            bar="title"
            size="sm"
            title={`${width}px`}
            controls="none"
            label={`The prices of a swimming pool at ${width}px`}
          >
            {/* The page in it really has this width, so its media queries are right. */}
            <BrowserFrameScreen pageSrc={page} screenWidth={width} ratio={ratio} />
          </BrowserFrame>
          <p className="text-center text-muted-foreground text-sm">{name}</p>
        </div>
      ))}
    </div>
  );
}
