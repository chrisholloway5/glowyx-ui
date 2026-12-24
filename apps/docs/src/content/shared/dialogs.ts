/** What the pages of Dialog, Alert Dialog and Drawer say in the same words. */

/** The note Dialog, Alert Dialog and Drawer share, about the description each has. */
export const descriptionNote = (part: string) => ({
  id: "description",
  title: "Lists in the description",
  text: `${part} is a paragraph, so a list or a second paragraph inside it is invalid HTML. For those, give it \`render={<div />}\`.`,
});
