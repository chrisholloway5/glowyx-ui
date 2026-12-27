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
