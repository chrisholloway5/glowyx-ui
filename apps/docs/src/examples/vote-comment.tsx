import { Vote } from "glowyx-ui";

export default function VoteComment() {
  return (
    <article className="flex w-full max-w-md flex-col gap-2 text-sm">
      <p className="font-medium">
        Jonas Weber <span className="font-normal text-muted-foreground">yesterday</span>
      </p>
      <p>The new timetable is worse for everybody who changes trains at the harbour.</p>
      <Vote
        label="Jonas's comment"
        down
        icon="thumb"
        layout="row"
        variant="soft"
        size="sm"
        defaultCount={-3}
        hideCount="until-voted"
      />
    </article>
  );
}
