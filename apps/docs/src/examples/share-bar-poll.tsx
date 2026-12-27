import { ShareBar } from "glowyx-ui";

const answers = [
  { answer: "Move the meeting to Tuesday", votes: 31 },
  { answer: "Keep it on Monday", votes: 17 },
];
const votes = answers.reduce((sum, answer) => sum + answer.votes, 0);

export default function ShareBarPoll() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <ShareBar
        data={answers}
        index="answer"
        series={{ key: "votes", label: "Votes" }}
        legend="table"
        label="When should we meet?"
        showLabel
        locale="en-US"
      />
      <p className="text-muted-foreground text-xs">{votes} of 60 people have voted.</p>
    </div>
  );
}
