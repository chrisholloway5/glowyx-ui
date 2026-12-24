import { BeamConnector, BeamConnectorLine, BeamConnectorNode } from "glowyx-ui";

const steps = [
  { id: "commit", name: "Commit", text: "Push to main" },
  { id: "build", name: "Build", text: "About a minute" },
  { id: "test", name: "Test", text: "In three browsers" },
  { id: "deploy", name: "Deploy", text: "To every region" },
];

export default function BeamConnectorPipeline() {
  return (
    <div className="@container w-full max-w-2xl">
      <BeamConnector
        label="From a commit to a release"
        className="flex flex-col items-center gap-10 @xl:flex-row @xl:justify-between"
      >
        {steps.map(({ id, name, text }, i) => (
          <BeamConnectorNode
            key={id}
            id={id}
            label={name}
            className="rounded-xl border border-border bg-card px-4 py-3 text-center text-sm shadow-xs"
          >
            <span className="block font-medium">{name}</span>
            <span className="text-muted-foreground">{text}</span>
            {i > 0 && (
              <BeamConnectorLine
                from={steps[i - 1]?.id ?? ""}
                to={id}
                shape="straight"
                arrow="end"
                delay={i * 0.4}
              />
            )}
          </BeamConnectorNode>
        ))}
      </BeamConnector>
    </div>
  );
}
