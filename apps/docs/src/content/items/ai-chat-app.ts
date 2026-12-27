import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "ai-chat-app",
  title: "AI Chat",
  description: "An app to talk with an assistant of your own, which keeps long talks easy to find.",
  category: "templates",
  keywords: [
    "chatbot",
    "assistant",
    "chat app",
    "llm",
    "conversation",
    "streaming",
    "knowledge base",
    "ask documents",
  ],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "New conversation",
      does: "Asks what somebody would like to know, with five questions to begin with and a box that takes files.",
      sections: [],
    },
    {
      path: "/chat",
      query: "?c=sample-pressing",
      title: "A conversation",
      does: "Shows every question as a card and its answer as it is written. The tabs at the edge lead to each question, and one key folds the talk into its register.",
      sections: [],
    },
    {
      path: "/chats",
      title: "All conversations",
      does: "Searches every word of all conversations, and renames, pins and deletes them.",
      sections: [],
    },
    {
      path: "/files",
      title: "Files",
      does: "Lists what the assistant reads and what somebody has added. A source leads to the very passage.",
      sections: [],
    },
    {
      path: "/settings",
      title: "Settings",
      does: "Sets how answers are written and read aloud, says what was used, and takes everything along or deletes it.",
      sections: [],
    },
    {
      path: "/privacy",
      title: "Privacy",
      does: "Says what stays in the browser and what is sent. A sample text, which says so until yours stands there.",
      sections: ["legal-page"],
    },
    {
      path: "/404",
      title: "For a wrong address",
      does: "Names the page that was probably meant.",
      sections: ["not-found-page"],
    },
  ],
  look: {
    pairing: "font-pairing-company",
    settings: { brand: "rose", gray: "clay", corners: "round", depth: "flat", motion: "calm" },
  },
  makeItYours: [
    {
      text: "The assistant is a stand-in with a few answers that were written beforehand. Yours goes into one function, `assistant` in `lib/assistant.ts`, which runs on the server alone: it gets the question and gives the answer piece by piece. No page has to change.",
    },
    {
      text: "The name, the web address and every page stand in `content/site.ts`. The sign is in `components/brand.tsx`, that of the browser's tab in `app/icon.svg`.",
    },
    {
      text: "The papers that the assistant reads stand in `content/papers.ts`, the questions to begin with in `content/starters.ts`, and the conversations that are there at first in `content/samples.ts`.",
    },
    {
      text: "The look stands in `content/look.ts` and `app/look.css`, and the colours of the cards in `app/globals.css`. `colour` in `content/site.ts` and `app/icon.svg` don't follow a new colour by themselves.",
    },
    {
      text: "Conversations are kept in the browser, by five functions in `lib/database.ts`. Put your server in their place if people should find them on every device.",
    },
    {
      text: "There is no sign-in, and whoever reaches the address can ask at your cost. `app/api/chat/route.ts` is the place to look who asks, and how often. The privacy notice is a sample and no legal advice.",
    },
  ],
  size: {
    limit: 450_000,
    styles: 90_000,
    why: "A conversation has the area that keeps its place while an answer grows, the box that takes files, the actions and sources of each answer and the list of all conversations beside it. The colours of code, the register, the choice of how to answer, a question for leave and the passage behind a source come after the page. Its seven pages share one file of styles, and an answer alone can hold thoughts, steps, sources, tables, code and a question for leave, each in every state.",
  },
  accessibility:
    "Each question is a heading, so a screen reader goes from one to the next by its own key. A short answer is read out once it is whole, of a long one only that it is there. Text from the assistant is drawn as text: no HTML of it runs, and a link that isn't safe stays words.",
} as const satisfies Item;
