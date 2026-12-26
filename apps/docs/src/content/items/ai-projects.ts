import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "ai-projects",
  category: "app-templates",
  family: "ai-knowledge",
  title: "AI: project space",
  description: "Chats, files and standing instructions for one piece of work, kept together.",
  keywords: [
    "AI workspace",
    "custom instructions",
    "system prompt editor",
    "shared chats",
    "project folders",
    "files for an assistant",
    "team assistant",
  ],
  makeItYours: [
    {
      text: "Your projects go in as `space`: what is there, and what the page asks of them. `ai-projects-types.ts` says what each field is for. Leave out what nobody may do, and its button goes. Until then the sample is shown, which is as before once the page is loaded again.",
      code: '<AiProjects\n  space={{\n    projects,\n    openId,\n    openProject: (id) => router.push(id ? "/projects/" + id : "/projects"),\n    ask: (project, question) => beginChat({ project, question }),\n    createProject,\n    changeProject,\n    changeInstructions,\n    putAway,\n    deleteProject,\n    addFiles,\n    removeFile,\n    restoreFile,\n    moveChat,\n  }}\n/>',
    },
    {
      text: "Whatever saves something can give a promise. The page waits for it, and with `false` or an error it says that nothing was saved and keeps the words. It says so too when somebody has closed the form or opened another project by then.",
      code: "changeInstructions: async (id, instructions) => {\n  const answer = await save(id, { instructions });\n  return answer.ok;\n}",
    },
    {
      text: "Send the instructions and the files that are `ready` along with each question: the line below the box promises it. If yours go along only in part, change `along` in the words.",
    },
    {
      text: "With `instructionsAt` in a project and `startedAt` in its chats, those that began before the instructions were changed say so. Leave both out if your chats always take the newest.",
    },
    {
      text: "`invite` opens your own way to let somebody in. The sample has none, since it has nobody to write to.",
      code: "invite: (project) => setSharing(project)",
    },
    {
      text: "`uploads` says which files may be added, how large each may be and how much room a project has. Your server has to look at them again. Leave `addFiles` out where nobody may add any.",
      code: '<AiProjects uploads={{ accept: ".pdf,.txt", maxSize: 10_000_000, room: 100_000_000 }} />',
    },
    {
      text: "Keep `notice` below the box. A model can be wrong and sound sure of it, and people have to know who is writing.",
    },
    {
      text: "Once `space` is yours, delete `ai-projects-sample.ts`, and `sample` in `ai-projects-data.tsx`.",
    },
  ],
  keyboard: [
    { keys: "Enter", action: "Sends the question." },
    { keys: "Shift Enter", action: "Begins a new line in the question." },
  ],
  accessibility:
    "The chats, the instructions, the files and the people are regions with names. The buttons below the box name what goes along with a question and move the focus there. Going from one project to another, or back to all, moves the focus to the heading. After the instructions are saved it goes back to the button that opened them. A screen reader hears why a file wasn't taken, what was moved or taken out, and how many chats a search has found. The page around it needs a `main`.",
} as const satisfies Item;
