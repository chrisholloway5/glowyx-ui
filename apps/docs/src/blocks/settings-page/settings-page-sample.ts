/*
 * Stands in for your server while the page has no `onSave` or no `onDelete`. It keeps nothing. Delete this
 * file once yours are there.
 */
export const pretend = async (): Promise<void> => {
  await new Promise((done) => setTimeout(done, 700));
};

export const sampleNote =
  "This is a sample: nothing was kept or deleted. Pass onSave and onDelete.";
