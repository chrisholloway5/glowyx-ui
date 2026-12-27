import { Vote } from "glowyx-ui";

export default function VoteAnswer() {
  return (
    <article className="flex w-full max-w-lg gap-3">
      <Vote
        label="Ana's answer"
        down
        variant="ghost"
        defaultValue={1}
        defaultCount={17}
        className="-ms-2"
      />
      <div className="flex min-w-0 flex-col gap-2 text-sm">
        <p>
          Prove the dough in the fridge overnight. It rises slowly there, tastes of more, and is
          firm enough in the morning to be cut with a knife.
        </p>
        <p>Take it out while the oven gets hot, no sooner.</p>
        <p className="text-muted-foreground">Ana Silva, two days ago</p>
      </div>
    </article>
  );
}
