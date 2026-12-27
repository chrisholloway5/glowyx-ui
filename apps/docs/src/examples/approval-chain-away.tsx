import { ApprovalChain } from "glowyx-ui";

export default function ApprovalChainAway() {
  return (
    <ApprovalChain
      className="max-w-lg"
      locale="en-US"
      steps={[
        {
          id: "lead",
          title: "Team lead",
          need: "one",
          due: "2026-01-12",
          people: [
            { id: "mara", name: "Mara Holt", state: "away", standIn: "Gil Pardo" },
            { id: "gil", name: "Gil Pardo", role: "Stands in", state: "waiting" },
          ],
        },
        { id: "people", title: "People team", need: "one", people: [] },
      ]}
    />
  );
}
