import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "ai-start",
  category: "app-templates",
  family: "ai-chat",
  title: "AI: start",
  description: "The first screen of an assistant: a greeting, a box to ask in and ideas to begin.",
  keywords: [
    "AI start page",
    "new chat screen",
    "prompt starters",
    "prompt suggestions",
    "empty chat",
    "assistant welcome screen",
  ],
  makeItYours: [
    {
      text: "The sentences stand in `kinds`, by kinds of work. Take what your people really ask for. What stands in `[square brackets]` is a blank: a press puts the sentence into the box and selects the first one, and nothing is sent.",
      code: '{ id: "write", label: "Write", sentences: ["Write a notice for the door: [what happens] on [day]."] }',
    },
    {
      text: "`onAsk` takes the question, as to open a conversation with it. Give `false`, or a promise of it, when that didn't work: the words come back into the box.",
      code: "<AiStart onAsk={async (question) => router.push(await newChat(question))} />",
    },
    {
      text: "To stay on the page, give your conversation as children once there is one. It takes the place of the greeting, and the same box goes to the foot, with what is typed and with the focus.",
      code: "<AiStart onAsk={send} status={status} onStop={stop}>\n  {messages.length > 0 && <Messages messages={messages} />}\n</AiStart>",
    },
    {
      text: "`trouble` says why nobody can ask right now: that no model is connected, or that there were too many questions. One can write meanwhile. With `until` it counts down, and then lets questions through.",
      code: '<AiStart trouble={{ kind: "limit", title: "20 questions an hour", until }} />',
    },
    {
      text: "`tools` puts more into the box beside the button, such as a ModelPicker.",
    },
    {
      text: "`recents` are the last conversations, for who comes to go on with one. Without any, nothing stands there.",
    },
    {
      text: "Keep `notice`. A model can be wrong and sound sure of it, and people have to know who is writing.",
    },
    {
      text: "Once your own answers come, delete `ai-start-talk.tsx`, `ai-start-conversation.tsx` and `ai-start-later.tsx`, and `sample` in `ai-start-data.tsx`.",
    },
  ],
  keyboard: [
    { keys: "Arrow keys", action: "Go from one kind of work to the next." },
    { keys: "Enter", action: "On a sentence, puts it into the box. In the box, asks." },
    { keys: "Shift Enter", action: "Begins a new line in the question." },
  ],
  accessibility:
    "The greeting is the page's heading. In each sentence a screen reader hears which words are to fill in. A question that still has a blank is held back once: it says which one, and the next Enter sends it as it stands. While an answer comes, its begin and its end are told, and not each word. The page around it needs a `main`.",
  motion:
    "Nothing moves by itself. In the sample the answer appears word by word, or at once with reduced motion.",
} as const satisfies Item;
