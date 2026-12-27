/** The questions on the first page: one press asks them. Five fit, as there are five colours of cards. */
export const starters = [
  {
    tab: "Pressing",
    question: "How much juice will our 42 crates give, and what does it cost to press them?",
  },
  { tab: "Trees", question: "Why are plums pruned in summer and not in winter?" },
  {
    tab: "Picking",
    question: "Which trees do we pick first? Write me a picking plan that I can print.",
  },
  {
    tab: "Letters",
    question:
      "Help me answer the council about the footpath along our hedge. Be friendly, but firm.",
  },
  { tab: "New here", question: "Explain the whole orchard year to somebody who is new here." },
] as const;
