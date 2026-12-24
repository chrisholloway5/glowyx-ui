import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger } from "glowyx-ui";
import { createRoot } from "react-dom/client";
import { copyText } from "../../src/lib/copy-text.js";

const fetched = () =>
  new Promise<string>((resolve) => setTimeout(() => resolve("fetched text"), 200));

function Copy({ name, source }: { name: string; source: Parameters<typeof copyText>[0] }) {
  return (
    <Button
      onClick={async (event) => {
        const button = event.currentTarget;
        const copied = await copyText(source, { near: button });
        button.dataset.copied = String(copied);
      }}
    >
      {name}
    </Button>
  );
}

function App() {
  return (
    <>
      <textarea
        aria-label="Paste here"
        onPaste={({ clipboardData, currentTarget }) => {
          currentTarget.dataset.pasted = JSON.stringify({
            text: clipboardData.getData("text/plain"),
            html: clipboardData.getData("text/html"),
          });
        }}
      />
      <Copy name="Copy text" source={"a line\n\tand another"} />
      <Copy name="Copy a table" source={{ text: "a\tb", html: "<b>a</b> b" }} />
      <Copy name="Copy what is fetched" source={fetched} />
      <Dialog>
        <DialogTrigger render={<Button />}>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Share</DialogTitle>
          <Copy name="Copy the link" source="from the dialog" />
        </DialogContent>
      </Dialog>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
