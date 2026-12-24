import { CodeFile } from "./code-file";
import { blockCode, blockFiles } from "./code-files";

/** Files, each in a box that scrolls: a block's run to hundreds of lines. */
export function FileList({ files }: { files: readonly { path: string; title: string }[] }) {
  return (
    <div className="flex flex-col gap-3 [&_pre]:max-h-96">
      {files.map((file) => (
        <CodeFile key={file.path} {...file} />
      ))}
    </div>
  );
}

/** A block's files exactly as they are in the repo, with the names they have there. */
export function BlockFiles({ id }: { id: string }) {
  return (
    <FileList files={blockFiles(id).map((name) => ({ path: blockCode(id, name), title: name }))} />
  );
}
