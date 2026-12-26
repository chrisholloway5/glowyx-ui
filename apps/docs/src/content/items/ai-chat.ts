import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "ai-chat",
  category: "app-templates",
  family: "ai-chat",
  title: "AI: chat",
  description:
    "A complete assistant: earlier chats, the conversation, sources and a box to ask in.",
  keywords: [
    "AI assistant page",
    "chatbot interface",
    "LLM chat",
    "conversation history",
    "answers with sources",
    "chat with file upload",
  ],
  makeItYours: [
    {
      text: "Your assistant goes in as `chat`: what was said, and what the page asks of it. `ai-chat-types.ts` says what each field is for. Until then the sample answers, and says so in each answer.",
      code: '<AiChat\n  chat={{\n    messages,\n    status,\n    send: (text, files) => ask({ text, files, model }),\n    stop,\n    resume,\n    retry,\n    edit,\n    showVersion,\n    chats,\n    chatId,\n    openChat: (id) => router.push("/chat/" + id),\n    newChat: () => router.push("/chat"),\n    renameChat,\n    deleteChat,\n    restoreChat,\n  }}\n/>',
    },
    {
      text: 'What an answer stands on comes as parts of the type `source`, and the text points to them with `[^1]`. A source that was taken away keeps its place with `href: ""`: the answer then says that it isn\'t there any more.',
      code: '{ type: "source", index: 1, title: "Opening hours", href: "https://…", quote: "Closed on Monday." }',
    },
    {
      text: "Give `false` from `send`, or a promise of it, when a question couldn't be sent: the words stay in the box. With `resume` an answer that was stopped, or that broke off, can go on where it is.",
      code: "send: async (text, files) => {\n  const answer = await ask({ text, files });\n  return answer.ok;\n}",
    },
    {
      text: "Keep `notice` and the line beside each answer. A model can be wrong and sound sure of it, and people have to know who is writing.",
    },
    {
      text: "`files` says what may go along with a question. `null` is for a company that allows nothing: the button goes, and a file that is dropped is refused in words.",
      code: '<AiChat files={{ accept: ".pdf,.txt", maxSize: 10_000_000, maxFiles: 5 }} />',
    },
    {
      text: "`readFile` uploads or reads each file as soon as it is chosen, so that one that can't be read is known before the question goes out. Throw, and it says so with a way to try again.",
      code: "<AiChat readFile={(file, signal) => upload(file, { signal })} />",
    },
    {
      text: "`previews` has the first words of each conversation, by its id. They tell two with the same title apart, and the search looks through them too.",
    },
    {
      text: "With `onFeedback` people are asked what is wrong with an answer that they mark. Without it nobody is asked, since nobody would read it.",
      code: "<AiChat onFeedback={(id, { reasons, note }) => save({ id, reasons, note })} />",
    },
    {
      text: "It is as high as the window. In a frame of your own, below a header, give it the height that is left.",
      code: '<AiChat className="h-full" />',
    },
    {
      text: "Once `chat` is yours, delete `ai-chat-sample.ts`, and `sample` with all above it that belongs to it in `ai-chat-data.tsx`.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Stops first at a link that skips the list and leads to the box." },
    { keys: "Enter", action: "Sends the question." },
    { keys: "Shift Enter", action: "Begins a new line in the question." },
    { keys: "Escape", action: "In a question that is being changed, leaves it as it was." },
  ],
  accessibility:
    "The list and the conversation are regions with names. A screen reader is told that an answer has begun, and that it is complete, was stopped or has failed, but doesn't read each word as it comes. Each question and answer has a heading that says who speaks, so one can jump from one to the next. The view doesn't follow the answer once somebody scrolls. In a narrow place the list or the conversation shows, and the focus goes along. The page around it needs a `main`.",
  motion:
    "An answer appears word by word, and a new question moves to the top. With reduced motion both are there at once.",
} as const satisfies Item;
