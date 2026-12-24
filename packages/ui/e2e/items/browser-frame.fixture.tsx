// Windows in places whose width matters, and one whose page scrolls. The first is the server's page and
// is taken over when the test says so.
import { BrowserFrame, BrowserFrameScreen } from "glowyx-ui";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server.browser";

function Shaped() {
  return (
    <div style={{ width: 640 }}>
      <BrowserFrame data-testid="shaped" label="Shaped" address="example.com">
        <BrowserFrameScreen screenWidth={1280} ratio={2}>
          <div style={{ height: 640 }} data-testid="shaped-page">
            <button type="button">Not to be reached</button>
          </div>
        </BrowserFrameScreen>
      </BrowserFrame>
    </div>
  );
}

const address = "https://reports.example.com/teams/forty-two/quarterly/settings";
const tabs = ["Settings", "A tab with a rather long title", "Inbox", "Calendar"];

function Places() {
  return (
    <>
      <div style={{ width: 320 }}>
        <BrowserFrame data-testid="tall" label="Tall">
          <BrowserFrameScreen screenWidth={1280}>
            <div style={{ height: 1000 }} data-testid="tall-page" />
          </BrowserFrameScreen>
        </BrowserFrame>
      </div>
      <div style={{ width: 280 }}>
        <BrowserFrame data-testid="narrow" address={address} />
        <BrowserFrame
          data-testid="narrow-tabs"
          bar="tabs"
          tabs={tabs.map((title) => ({ title }))}
        />
      </div>
      <div style={{ width: 150 }}>
        <BrowserFrame data-testid="tiny" address={address} />
      </div>
      <div style={{ width: 640 }}>
        <BrowserFrame data-testid="long" label="A long page" address={address}>
          <BrowserFrameScreen screenWidth={1280} scroll maxHeight={200}>
            <div style={{ height: 3000 }}>
              <a href="#top">Not to be reached either</a>
            </div>
          </BrowserFrameScreen>
        </BrowserFrame>
        <BrowserFrame label="Live" interactive actions={<button type="button">Open</button>}>
          <BrowserFrameScreen>
            <button type="button">Press me</button>
          </BrowserFrameScreen>
        </BrowserFrame>
      </div>
      <div style={{ width: 200 }}>
        <BrowserFrame data-testid="framed" label="Framed">
          <BrowserFrameScreen
            screenWidth={800}
            pageSrc={`data:text/html,${encodeURIComponent("<style>p{color:rgb(200,0,0)}@media(min-width:800px){p{color:rgb(0,0,200)}}</style><p>Wide</p>")}`}
          />
        </BrowserFrame>
      </div>
    </>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = document.getElementById("root")!;
const first = root.appendChild(document.createElement("div"));
first.innerHTML = renderToString(<Shaped />);
Object.assign(window, { takeOver: () => hydrateRoot(first, <Shaped />) });
createRoot(root.appendChild(document.createElement("div"))).render(<Places />);
