import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "ai-documents",
  category: "app-templates",
  family: "ai-knowledge",
  title: "AI: ask your documents",
  description: "Questions about your own files, with answers that point to the exact passage.",
  keywords: [
    "chat with PDF",
    "document question answering",
    "RAG interface",
    "answers with citations",
    "knowledge base assistant",
    "search in files",
    "highlighted source text",
  ],
  makeItYours: [
    {
      text: "Your files and your assistant go in as `desk`: what is there, and what the page asks of them. `ai-documents-types.ts` says what each field is for. Until then the sample answers, and says so in each answer.",
      code: "<AiDocuments\n  desk={{\n    files,\n    addFiles: upload,\n    removeFile,\n    restoreFile,\n    retryFile,\n    turns,\n    status,\n    ask: (question, files) => ask({ question, files }),\n    stop,\n    retry,\n  }}\n/>",
    },
    {
      text: "What an answer stands on comes as `passages`, and its text points to them with `[^1]`. Give the words of the file in `quote`. The page looks for them itself, also on the other pages of the file, and marks them. When they stand nowhere, the list of sources says so before anybody opens one.",
      code: '{ index: 1, file: "minutes", name: "Minutes.pdf", page: 2, quote: "The meeting agrees to a new roof." }',
    },
    {
      text: "A passage whose file is gone keeps its `name`, so that the answer can say what it stood on. With `changedAt` a file says that it is newer than an answer.",
    },
    {
      text: "The text of a page is shown. To show the page as it looks, draw it in `renderPage`, which is told the words to mark.",
      code: "<AiDocuments\n  desk={desk}\n  renderPage={(file, page, passage) => (\n    <PdfPage src={urlOf(file)} page={page} mark={passage?.quote} />\n  )}\n/>",
    },
    {
      text: "Give `false` from `ask`, or a promise of it, when a question couldn't be sent: the words stay in the box.",
      code: "ask: async (question, files) => {\n  const answer = await send({ question, files });\n  return answer.ok;\n}",
    },
    {
      text: "Leave `addFiles` out where nobody may add files: the buttons go, and a file that is dropped is refused in words. `uploads` says which kinds, how large and how many. Your server has to look at them again.",
    },
    {
      text: "Keep `notice` and the line below each answer. A model can be wrong and sound sure of it, and people have to know who is writing.",
    },
    {
      text: "It is as high as the window. In a frame of your own, below a header, give it the height that is left.",
      code: '<AiDocuments className="h-full" />',
    },
    {
      text: "Once `desk` is yours, delete `ai-documents-sample.ts`, and `sample` in `ai-documents-data.tsx`.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Stops first at a link that skips the files and leads to the box." },
    { keys: "Enter", action: "Sends the question. On a passage, opens its page at the words." },
    { keys: "Shift Enter", action: "Begins a new line in the question." },
    { keys: "Escape", action: "In an open file, goes back to the passage that led there." },
  ],
  accessibility:
    "The files, the conversation and an open file are regions with names. A passage is a button with the name of its file and the page. It moves the focus to the marked words, which begin with “The passage”, and closing the file moves it back. A screen reader is told that an answer has begun, and that it is complete, was stopped or has failed, but doesn't read each word as it comes. In a narrow place the files, the conversation or a file shows, and the focus goes along. The page around it needs a `main`.",
  motion:
    "An answer appears word by word, and a new question moves to the top. With reduced motion both are there at once.",
} as const satisfies Item;
