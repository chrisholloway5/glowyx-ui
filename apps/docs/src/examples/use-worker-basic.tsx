"use client";

import { Button, Progress, useWorker } from "glowyx-ui";
import { useState } from "react";

/**
 * In your app this is a file of its own, in which `answerCalls` does all the sending. Here it is a
 * text, so that the example stays in one file.
 */
const file = `
self.onmessage = ({ data: { id, input } }) => {
  let count = 0;
  for (let number = 2; number <= input; number++) {
    let isPrime = true;
    for (let by = 2; by * by <= number && isPrime; by++) isPrime = number % by !== 0;
    if (isPrime) count++;
    if (number % 100000 === 0) self.postMessage({ glowyx: "progress", id, value: number / input });
  }
  self.postMessage({ glowyx: "answer", id, output: count });
};
`;

let address: string | undefined;
const start = () => {
  address ??= URL.createObjectURL(new Blob([file], { type: "text/javascript" }));
  return new Worker(address);
};

export default function UseWorkerBasic() {
  const { run, pending, progress, error, cancel } = useWorker<number, number>(start);
  const [said, setSaid] = useState("");

  const count = async () => {
    setSaid("");
    const result = await run(20_000_000);
    if (result.ok) setSaid(`${result.data.toLocaleString("en-GB")} prime numbers.`);
    else if (result.reason === "cancelled") setSaid("Stopped.");
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <p className="text-sm">
        How many prime numbers are there below twenty million? The page stays quick meanwhile.
      </p>
      <Progress aria-label="Counting" value={progress * 100} />
      <div className="flex gap-2">
        <Button loading={pending} onClick={count}>
          Count them
        </Button>
        <Button variant="outline" onClick={cancel}>
          Stop
        </Button>
      </div>
      <p role="status" className="min-h-5 text-sm">
        {error ? "The worker couldn't do it." : said}
      </p>
    </div>
  );
}
