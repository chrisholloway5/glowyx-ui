import { AspectRatio } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const large = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="3000"><rect width="2000" height="3000" fill="red"/></svg>',
)}`;
const words = "Many short words that need a few lines. ".repeat(30);

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ width: 300 }}>
    <AspectRatio data-testid="empty" ratio="photo">
      {/* No address yet. */}
      <img alt="A lake" />
    </AspectRatio>
    <AspectRatio data-testid="picture" ratio="photo">
      <img src={large} alt="A tall red wall" />
    </AspectRatio>
    <AspectRatio data-testid="source" ratio="photo">
      <picture>
        <source media="(min-width: 1px)" srcSet={large} />
        <img src={large} alt="A tall red wall" />
      </picture>
    </AspectRatio>
    <AspectRatio data-testid="frame" ratio="square">
      <iframe title="A map" srcDoc="<p>Map</p>" />
    </AspectRatio>
    <AspectRatio data-testid="caption" ratio="wide">
      <img src={large} alt="" />
      <p>{words}</p>
    </AspectRatio>
    <AspectRatio data-testid="text" ratio="wide" fit="none">
      <p>{words}</p>
    </AspectRatio>
    <AspectRatio data-testid="least" ratio="wide" minHeight="180px" />
    <AspectRatio data-testid="least with text" ratio="wide" minHeight="50px">
      <p>{words}</p>
    </AspectRatio>
    <AspectRatio data-testid="by height" ratio="photo" style={{ height: 100, width: "auto" }}>
      <img src={large} alt="A tall red wall" />
    </AspectRatio>
    <AspectRatio data-testid="on top" ratio="square">
      <img src={large} alt="" />
      <button type="button" style={{ placeSelf: "center" }}>
        Play
      </button>
    </AspectRatio>
  </main>,
);
