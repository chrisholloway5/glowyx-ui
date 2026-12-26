import { Dialog, DialogContent, DialogTitle, FilePreview } from "glowyx-ui";
import { useRef, useState } from "react";

const drawing = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"/>';
const picture = `data:image/svg+xml,${encodeURIComponent(drawing)}`;
const icon = `data:image/svg+xml,${encodeURIComponent(drawing.replace("600", "32").replace("300", "32"))}`;

const page = new File(
  [`<script>window.ran = "html"</script>\n${"A long line of the page. ".repeat(40)}\n`.repeat(60)],
  "page.html",
  { type: "text/html" },
);

export function LongText() {
  return <FilePreview file={page} height={200} textLimit={20_000} />;
}

/** The address of the picture comes with a press, and then an icon in its place. */
export function Late() {
  const [url, setUrl] = useState<string>();
  return (
    <div style={{ width: 400 }}>
      <button type="button" onClick={() => setUrl(url ? icon : picture)}>
        Next
      </button>
      <FilePreview file={{ name: "bay.svg", url }} height={240} />
      <p data-testid="after">After it</p>
    </div>
  );
}

/** A stranger's page under the name of a PDF, on the page's own site. */
export function FalsePdf() {
  return <FilePreview file={{ name: "report.pdf", url: "/files/report.pdf" }} height={200} />;
}

export function LongName() {
  return (
    <div style={{ width: 260 }}>
      <FilePreview file={{ name: `${"harbour".repeat(20)} final.pages`, url: "#a" }} />
    </div>
  );
}

const drawings = new File(["PK"], "Drawings.zip", { type: "application/zip" });

export function InADialog() {
  const [open, setOpen] = useState(false);
  const pressed = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button type="button" ref={pressed} onClick={() => setOpen(true)}>
        Drawings.zip
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent finalFocus={pressed}>
          <DialogTitle>Drawings.zip</DialogTitle>
          <FilePreview file={drawings} height="50vh" />
        </DialogContent>
      </Dialog>
    </>
  );
}
