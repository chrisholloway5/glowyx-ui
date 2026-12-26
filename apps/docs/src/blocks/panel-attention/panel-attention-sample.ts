/*
 * Stands in for your server while the panel has neither `items` nor functions of its own. It changes nothing
 * and sends nothing. Delete this file once yours are there.
 */
export const pretend = async (): Promise<void> => {
  await new Promise((done) => setTimeout(done, 600));
};

export const sampleNote =
  "This is a sample: nothing was sent or changed. Pass your own items, and functions such as onAct.";
