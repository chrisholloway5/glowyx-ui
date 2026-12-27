import { ApprovalChain } from "glowyx-ui";

export default function ApprovalChainYours() {
  return (
    <ApprovalChain
      className="max-w-lg"
      locale="en-US"
      takenBack="Prices changed on 3 May: approvals before that don't count."
      steps={[
        {
          id: "lead",
          title: "Team lead",
          need: "all",
          people: [{ id: "mara", name: "Mara Holt", state: "yes" }],
        },
        {
          id: "finance",
          title: "Finance",
          need: "one",
          people: [
            {
              id: "ben",
              name: "Ben Okoro",
              state: "no",
              note: "The budget for May is spent.",
              at: "2026-05-04T14:00:00Z",
            },
          ],
        },
        {
          id: "board",
          title: "Board",
          need: "all",
          people: [{ id: "dov", name: "Dov Harel", state: "waiting" }],
        },
      ]}
    />
  );
}
