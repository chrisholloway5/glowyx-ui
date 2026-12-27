import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "cta-light",
  category: "website-templates",
  family: "calls-plain",
  title: "Call to Action: Over Light",
  description:
    "A dark panel with moving light behind one large sentence, for the end of a showy page.",
  keywords: ["call to action", "cta", "dark", "banner", "animated background", "launch", "event"],
  makeItYours: [
    {
      text: "The light is an element in `cta-light-data.tsx`: `Beams` in ours. `Aurora` and `Particles` go there just as well.",
      code: "export const light: ReactNode = <Aurora />;",
    },
    {
      text: "Has the page something that moves already, such as an effect in its hero? Then write `null`: a light that stands still remains, and the button goes.",
    },
    {
      text: "Up to 60 letters the sentence is as large as the panel allows, and longer ones are set smaller. A few words that ask for one thing are what this panel is for.",
    },
    { text: "The small line on top is for when, where or for whom. It can be `null`." },
  ],
  accessibility:
    "A section named by its sentence, an h2. The light is hidden from screen readers and takes no press. The button that stops it comes before the call and says what it does next. The panel is dark in both modes, and all that stands in it takes the colours of the dark theme. In forced colours the light goes and the panel has a border.",
  motion:
    "The light moves slowly, only while the panel is in view, and stops by its button. With reduced motion it stands still, and there is no button.",
} as const satisfies Item;
