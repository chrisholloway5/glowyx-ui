import { useWorker } from "glowyx-ui";
import { useState } from "react";

/** One button for each input, and what came of the last ones. The test serves the files. */
export function Page() {
  const [file, setFile] = useState("/sum.js");
  const [said, setSaid] = useState<string[]>([]);
  const { run, pending, progress, cancel } = useWorker<unknown, unknown>(
    () => new Worker(file, { type: "module" }),
  );
  const ask = async (input: unknown, transfer?: Transferable[]) => {
    const result = await run(input, transfer);
    const words = result.ok
      ? JSON.stringify(result.data)
      : `${result.reason}: ${(result.error as Error).name}: ${(result.error as Error).message}`;
    setSaid((all) => [...all, words]);
  };
  const buffer = new ArrayBuffer(8);
  return (
    <>
      <button type="button" onClick={() => ask("sum")}>
        Sum
      </button>
      <button type="button" onClick={() => ask("for ever")}>
        For ever
      </button>
      <button type="button" onClick={() => ask("crash")}>
        Crash
      </button>
      <button type="button" onClick={() => ask(() => 1)}>
        A function
      </button>
      <button
        type="button"
        onClick={() =>
          ask(buffer, [buffer]).then(() => setSaid((all) => [...all, `${buffer.byteLength} left`]))
        }
      >
        A buffer
      </button>
      <button type="button" onClick={() => setFile("/missing.js")}>
        Another file
      </button>
      <button type="button" onClick={cancel}>
        Cancel
      </button>
      <output>{pending ? `working ${progress}` : "idle"}</output>
      <ul>
        {said.map((words, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the lines are only added to.
          <li key={at}>{words}</li>
        ))}
      </ul>
    </>
  );
}
