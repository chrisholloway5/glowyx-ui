import {
  Attachment,
  AttachmentList,
  type AttachmentListProps,
  type AttachmentProps,
} from "glowyx-ui";
import { type ReactNode, useRef, useState } from "react";

/** Widths count here, so the font is one that every computer has. */
const Column = ({ width, children }: { width: number; children: ReactNode }) => (
  <div data-testid="column" style={{ width, margin: 24, fontFamily: "Arial, sans-serif" }}>
    {children}
  </div>
);

const picture =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"%3E%3Cpath fill="%238ea3e0" d="M0 0h160v120H0z"/%3E%3C/svg%3E';
const long = "Minutes of the general meeting of the housing association in spring.pdf";
const states: AttachmentProps["status"][] = ["uploading", "processing", "ready"];

/** Every state of a tile that isn't one of a failure, with a picture and without. */
export const Tiles = () => (
  <Column width={600}>
    {(["sm", "md", "lg"] as const).map((size) => (
      <AttachmentList key={size} label={size}>
        {states.map((status) => (
          <Attachment key={status} name={long} {...{ size, status }} />
        ))}
        {states.map((status) => (
          <Attachment key={`${status}-picture`} name="a.jpg" src={picture} {...{ size, status }} />
        ))}
      </AttachmentList>
    ))}
  </Column>
);

/** What people choose: a picture, a file that only says it is one, and a picture with a script in it. */
export function Chosen() {
  const [files, setFiles] = useState<File[]>([]);
  const choose = () =>
    document.createElement("canvas").toBlob((blob) => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60" onload="top.ran = 1"><script>top.ran = 1</script><path d="M0 0h80v60H0z"/></svg>';
      setFiles([
        new File([blob as Blob], "Drawn.png", { type: "image/png" }),
        new File(["not a picture"], "Broken.jpg", { type: "image/jpeg" }),
        new File([svg], "Script.svg", { type: "image/svg+xml" }),
      ]);
    });
  return (
    <Column width={400}>
      <button type="button" onClick={choose}>
        Choose
      </button>
      <AttachmentList>
        {files.map((file) => (
          <Attachment key={file.name} file={file} />
        ))}
      </AttachmentList>
    </Column>
  );
}

interface FilesProps extends AttachmentListProps {
  names: string[];
}
function Files({ names: start, ...props }: FilesProps) {
  const [names, setNames] = useState(start);
  const field = useRef<HTMLTextAreaElement>(null);
  return (
    <Column width={400}>
      {names.length > 0 && (
        <AttachmentList {...props} onEmptyFocus={() => field.current?.focus()}>
          {names.map((name) => (
            <Attachment
              key={name}
              name={name}
              onRemove={() => setNames((all) => all.filter((each) => each !== name))}
            />
          ))}
        </AttachmentList>
      )}
      <textarea ref={field} aria-label="Message" />
      <button type="button" onClick={() => setNames((all) => [...all, "New.pdf"])}>
        Add
      </button>
    </Column>
  );
}
export const Prompt = () => <Files names={["One.pdf", "Two.pdf", "Three.pdf"]} />;
export const Twelve = () => (
  <Files layout="scroll" names={Array.from({ length: 12 }, (_, i) => `File ${i + 1}.pdf`)} />
);

export function Opens() {
  const [removed, setRemoved] = useState(false);
  return (
    <Column width={400}>
      <AttachmentList>
        <Attachment name="Terrace.jpg" src={picture} href="#terrace" />
        <Attachment name={long} href="#minutes" onRemove={() => setRemoved(true)} />
        <Attachment variant="row" name={long} href="#row" onRemove={() => {}} />
      </AttachmentList>
      <output>{removed ? "removed" : ""}</output>
    </Column>
  );
}

/** A name with room beside it, as a link and as plain text. */
export const Short = () => (
  <Column width={400}>
    <AttachmentList>
      <Attachment name="a.md" href="#a" />
      <Attachment name="b.md" />
    </AttachmentList>
  </Column>
);

/** Every form and state with long words, in a column as narrow as on a small phone with large letters. */
export const Narrow = () => (
  <Column width={220}>
    <AttachmentList>
      {(["tile", "row", "chip"] as const).flatMap((variant) =>
        ([...states, "error"] as const).map((status) => (
          <Attachment
            key={`${variant}-${status}`}
            name={long}
            bytes={1_200_000}
            progress={40}
            error="This file is larger than the 20 MB that can be sent"
            onRetry={() => {}}
            onRemove={() => {}}
            {...{ variant, status }}
          />
        )),
      )}
    </AttachmentList>
  </Column>
);
