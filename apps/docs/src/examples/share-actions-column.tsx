import { Heading, ShareActions } from "glowyx-ui";

export default function ShareActionsColumn() {
  return (
    <article className="flex w-full max-w-xl gap-6">
      <ShareActions
        layout="column"
        className="shrink-0 self-start border-border border-t pt-3"
        actions={["device", "copy", "email", "print"]}
        url="https://kelpworth.example/guides/first-winter"
        title="The first winter of a rooftop garden"
      />
      <div className="min-w-0">
        <Heading level={2} size="title-md">
          The first winter of a rooftop garden
        </Heading>
        <p className="mt-3 text-pretty leading-relaxed">
          Wind does more harm up here than frost. By January we had tied down everything that was
          taller than a hand, and moved the herbs behind the water tank. What stood in clay was lost
          by the second cold week; what stood in felt came through.
        </p>
        <p className="mt-3 text-pretty leading-relaxed">
          In February we stopped watering by the calendar and began to lift the pots instead. A
          light one gets water, a heavy one waits.
        </p>
      </div>
    </article>
  );
}
