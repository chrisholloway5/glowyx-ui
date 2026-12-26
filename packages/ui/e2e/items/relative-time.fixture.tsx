import { RelativeTime, type RelativeTimeProps } from "glowyx-ui";
import { createRoot } from "react-dom/client";
import { FittedWords } from "./fitted.js";

/** Three hours before 14:00 in Berlin on 24 December, which the spec sets the clock to. */
const sent = "2026-12-24T10:00:00Z";
const Time = (props: Omit<RelativeTimeProps, "value">) => (
  <RelativeTime value={sent} timeZone="Europe/Berlin" locale="en-US" {...props} />
);

function Scenes() {
  return (
    <main style={{ margin: 24 }}>
      <ul data-testid="words">
        <li>
          <Time />
        </li>
        <li>
          <Time unitStyle="short" />
        </li>
        <li>
          <Time format="elapsed" />
        </li>
        <li>
          <Time locale="fr" />
        </li>
        <li>
          <Time locale="he" />
        </li>
      </ul>
      <p>
        Backup: <Time tooltip data-testid="tooltip" />
      </p>
      <div style={{ fontVariantNumeric: "tabular-nums" }}>
        <FittedWords
          ways={[
            <Time key="as it is" tooltip />,
            <Time key="without its room" tooltip className="mx-0 px-0" />,
          ]}
          plain="3 hours ago"
        />
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scenes />);
