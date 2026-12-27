import { sendWithProgress, useUpload } from "glowyx-ui";

export function Film() {
  const { upload, files } = useUpload({
    begin: async () => ({ id: "u1" }),
    send: async ({ id, index, piece, signal, onProgress }) => {
      const { status } = await sendWithProgress(`/api/${id}/${index}`, piece, {
        method: "PUT",
        signal,
        onProgress,
      });
      if (status !== 200) throw new Error("not taken");
    },
    finish: async ({ id }) => {
      await fetch(`/api/${id}`, { method: "POST" });
    },
    pieceSize: 100_000,
  });
  return (
    <>
      <input
        type="file"
        aria-label="Film"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload(file);
        }}
      />
      {files.map((one) => (
        <p key={one.id}>
          {one.status} {Math.round(one.progress)}
        </p>
      ))}
    </>
  );
}

/** Goes on after a new load, with a server that says no more than its id. */
export function Kept() {
  const { upload, files, resume } = useUpload({
    begin: async (file, { id, signal }) => {
      const body = JSON.stringify({ size: file.size, id });
      return (await fetch("/api/open", { method: "POST", body, signal })).json();
    },
    send: async ({ id, index, piece, signal }) => {
      const { status } = await sendWithProgress(`/api/${id}/${index}`, piece, { signal });
      if (status !== 200) throw new Error(`refused with ${status}`);
    },
    finish: async ({ id }) => {
      await fetch(`/api/${id}/end`, { method: "POST" });
    },
    shouldRetry: (error) => !(error as Error).message.startsWith("refused"),
    pieceSize: 1000,
    atOnce: 1,
    tries: 2,
    rememberKey: "films",
  });
  return (
    <>
      <input
        type="file"
        aria-label="Film"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload(file);
          // Else the same file, chosen again, is no change.
          event.target.value = "";
        }}
      />
      <button type="button" onClick={() => resume()}>
        Go on
      </button>
      {files.map((one) => (
        <p key={one.id}>
          {one.status} {(one.error as Error | undefined)?.message}
        </p>
      ))}
    </>
  );
}
