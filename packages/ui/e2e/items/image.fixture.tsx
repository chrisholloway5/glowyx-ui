// Pictures that arrive when image.spec.ts lets them: it answers for http://pictures.test.
import { Image } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const at = (name: string) => `http://pictures.test/${name}.svg`;

function Scenes() {
  const [dark, setDark] = useState(false);
  const [src, setSrc] = useState(at("first"));
  return (
    <div style={{ width: 300 }}>
      <Image src={at("late")} alt="Late" ratio={3} data-testid="late" />
      <Image src={at("sized")} alt="Sized" width={120} height={60} data-testid="sized" />
      <p data-testid="below">Below both</p>

      <div className={dark ? "dark" : undefined}>
        <Image src={at("day")} darkSrc={at("night")} alt="Plan" ratio={3} />
      </div>
      <button type="button" onClick={() => setDark(!dark)}>
        Other mode
      </button>

      <Image src={src} alt="Changing" ratio={3} placeholder="none" data-testid="changing" />
      <button type="button" onClick={() => setSrc(at("second"))}>
        Next picture
      </button>

      <div data-testid="narrow" style={{ width: 80 }}>
        <Image src={at("sized")} alt="Narrow" width={120} height={60} />
      </div>
      <p>
        <Image src={at("gone")} alt="Gone" />
      </p>
    </div>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Scenes />);
