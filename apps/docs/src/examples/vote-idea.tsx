"use client";

import { Vote } from "glowyx-ui";

const ideas = [
  { title: "Shared calendar", text: "See who is away before you plan a meeting.", votes: 128 },
  { title: "Export to a spreadsheet", text: "All rows, with the filters that are set.", votes: 41 },
  { title: "Dark mode for e-mails", text: "The page has it, its e-mails don't.", votes: 9 },
];

/** Stands for your server. */
async function save() {
  await new Promise((resolve) => setTimeout(resolve, 600));
}

export default function VoteIdea() {
  return (
    <ul className="flex w-full max-w-md flex-col gap-5">
      {ideas.map(({ title, text, votes }) => (
        <li key={title} className="flex items-center gap-4">
          <Vote label={`Vote for: ${title}`} defaultCount={votes} onValueChange={save} />
          <div className="min-w-0 text-sm">
            <h3 className="font-medium text-base">{title}</h3>
            <p className="text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
