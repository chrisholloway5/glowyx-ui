/*
 * Stands in for your server while the section has no `onAdd` or no `onUndo`. It keeps nothing. Delete
 * this file once yours are there.
 */
export const pretend = async (): Promise<void> => {
  await new Promise((done) => setTimeout(done, 600));
};

export const sampleNote = "This is a sample: nothing was sent. Pass onAdd and onUndo.";
