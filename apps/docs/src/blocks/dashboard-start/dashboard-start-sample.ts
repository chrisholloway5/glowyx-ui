/*
 * Stands in for your server while the page has neither `waiting` nor `onDone`. It changes nothing and sends
 * nothing. Delete this file once yours are there.
 */
export const pretend = async (): Promise<void> => {
  await new Promise((done) => setTimeout(done, 600));
};

export const sampleNote =
  "This is a sample: nothing was sent or changed. Pass your own waiting, and onDone.";
