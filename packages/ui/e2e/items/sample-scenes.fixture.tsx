import { createRoot } from "react-dom/client";
import {
  SceneBoard,
  SceneCalendar,
  SceneChart,
  SceneChat,
  SceneChecklist,
  SceneEditor,
  SceneFlow,
  SceneInbox,
  SceneMap,
  SceneProfile,
  SceneTable,
} from "../../src/components/ui/sample-scenes.js";

const screens = {
  inbox: SceneInbox,
  board: SceneBoard,
  chart: SceneChart,
  calendar: SceneCalendar,
  checklist: SceneChecklist,
  chat: SceneChat,
  table: SceneTable,
  map: SceneMap,
  profile: SceneProfile,
  flow: SceneFlow,
  editor: SceneEditor,
};
const phones = {
  checklist: SceneChecklist,
  chat: SceneChat,
  chart: SceneChart,
  calendar: SceneCalendar,
};

function Fixture() {
  return (
    <>
      {[160, 960].map((width) => (
        <div key={width} style={{ width }}>
          {Object.entries(screens).flatMap(([name, Scene]) =>
            (["standard", "wide"] as const).flatMap((ratio) =>
              (["full", "compact"] as const).map((density) => (
                <Scene
                  key={`${name} ${ratio} ${density}`}
                  data-testid="screen"
                  data-shown={`${name} ${ratio} ${density} ${width}`}
                  ratio={ratio}
                  density={density}
                />
              )),
            ),
          )}
        </div>
      ))}
      <div style={{ width: 300 }}>
        {Object.entries(phones).flatMap(([name, Scene]) =>
          (["full", "compact"] as const).map((density) => (
            <Scene
              key={`${name} ${density}`}
              data-testid="phone"
              data-shown={`${name} ${density}`}
              ratio="phone"
              density={density}
            />
          )),
        )}
      </div>
      <div style={{ width: 640 }}>
        {Object.entries(screens).flatMap(([name, Scene]) =>
          (["start", "end"] as const).flatMap((crop) =>
            (["standard", "wide"] as const).map((ratio) => (
              <Scene
                key={`${name} ${crop} ${ratio}`}
                data-testid="quarter"
                data-shown={`${name} ${crop} ${ratio}`}
                ratio={ratio}
                crop={crop}
              />
            )),
          ),
        )}
      </div>
      <div data-testid="box" style={{ containerType: "inline-size", width: 700 }}>
        <SceneBoard data-testid="cropped" crop="start" />
      </div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Fixture />);
