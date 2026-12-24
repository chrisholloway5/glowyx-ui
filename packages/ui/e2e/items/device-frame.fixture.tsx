// Devices in places that jsdom can't measure: a narrow one, and one with a page that scrolls and has a
// bar of its own at the edge. The first is the server's page, taken over when the test says so.
import { DeviceFrame, DeviceFrameScreen } from "glowyx-ui";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server.browser";

function Medium() {
  return (
    <DeviceFrame data-testid="medium" label="Medium">
      <DeviceFrameScreen screenWidth={390}>
        <div style={{ width: 390, height: 844 }} data-testid="medium-page">
          <button type="button">Not to be reached</button>
        </div>
      </DeviceFrameScreen>
    </DeviceFrame>
  );
}

function Places() {
  return (
    <>
      <div style={{ width: 150 }}>
        <DeviceFrame device="laptop" size="lg" data-testid="narrow" label="Narrow">
          <DeviceFrameScreen screenWidth={1280}>
            <div style={{ width: 1280, height: 800 }} data-testid="narrow-page" />
          </DeviceFrameScreen>
        </DeviceFrame>
      </div>
      <DeviceFrame data-testid="long" label="A long page">
        <DeviceFrameScreen screenWidth={390} scroll>
          <div style={{ height: 3000 }}>
            <a href="#top">Not to be reached either</a>
            <div
              data-testid="bar"
              style={{ position: "fixed", insetInline: 0, bottom: 0, height: 80 }}
            />
          </div>
        </DeviceFrameScreen>
      </DeviceFrame>
      <DeviceFrame data-testid="live" label="Live" interactive>
        <DeviceFrameScreen>
          <button type="button">Press me</button>
        </DeviceFrameScreen>
      </DeviceFrame>
    </>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = document.getElementById("root")!;
const first = root.appendChild(document.createElement("div"));
first.innerHTML = renderToString(<Medium />);
Object.assign(window, { takeOver: () => hydrateRoot(first, <Medium />) });
createRoot(root.appendChild(document.createElement("div"))).render(<Places />);
