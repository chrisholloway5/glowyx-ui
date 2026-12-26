import {
  AgentScreen,
  type AgentScreenInput,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="500"><path fill="${color}" d="M0 0h1000v500H0z"/></svg>`,
  )}`;
const colors = ["red", "green", "blue", "teal"];

function App() {
  const [turn, setTurn] = useState(0);
  const [control, setControl] = useState<"agent" | "person">("agent");
  const [sent, setSent] = useState<AgentScreenInput[]>([]);
  const screen = (
    <AgentScreen
      src={picture(colors[turn % colors.length] as string)}
      alt="One colour"
      width={1000}
      height={500}
      pointer={{ x: 250, y: 400 }}
      address="a-rather-long-name.example/some/page"
      control={control}
      onControlChange={setControl}
      onInput={(input) => setSent((last) => [...last, input])}
      onStop={() => {}}
      actions={[{ id: "a", label: "Opened the page", src: picture("gold") }]}
    />
  );
  return (
    <div style={{ padding: 20, minHeight: 2000 }}>
      <button type="button" onClick={() => setTurn(turn + 1)}>
        Next picture
      </button>
      <button type="button" onClick={() => setControl("agent")}>
        Take it away
      </button>
      <div data-testid="ltr" style={{ maxWidth: 500 }}>
        {screen}
      </div>
      <div data-testid="rtl" dir="rtl" style={{ maxWidth: 700 }}>
        <AgentScreen width={1000} height={500} src={picture("red")} pointer={{ x: 250, y: 400 }} />
      </div>
      <div data-testid="shrinks" style={{ width: "fit-content" }}>
        <AgentScreen src={picture("red")} label="In a box that shrinks to fit" />
      </div>
      <AgentScreen src={picture("red")} label="Nothing below it" control="person" />
      <Dialog>
        <DialogTrigger
          render={<AgentScreen variant="thumbnail" src={picture("red")} alt="Small one" />}
        />
        <DialogContent>
          <DialogTitle>Large one</DialogTitle>
          {screen}
        </DialogContent>
      </Dialog>
      <output>{JSON.stringify(sent)}</output>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
