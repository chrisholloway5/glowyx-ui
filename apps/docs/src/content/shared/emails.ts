/** What the pages of the parts of an email say in the same words. */

/** The note under the props table of a part of an email. They take no `render`: an email is sent, not used. */
export const emailPartNote = (element: string, name = element) => ({
  text: `Renders a ${name}, and also takes any attribute of it. More on them at`,
  label: "MDN",
  href: `https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/${element}`,
});
