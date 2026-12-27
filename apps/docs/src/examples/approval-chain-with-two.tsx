import { ApprovalChain } from "glowyx-ui";

export default function ApprovalChainWithTwo() {
  return (
    <ApprovalChain
      orientation="horizontal"
      locale="en-US"
      steps={[
        {
          id: "plan",
          title: "Plan",
          need: 2,
          people: [
            { id: "a", name: "Ana Lima", state: "yes" },
            { id: "b", name: "Bo Aker", state: "yes" },
            { id: "c", name: "Caro Weil", state: "waiting" },
          ],
        },
        {
          id: "safety",
          title: "Safety",
          need: "all",
          people: [{ id: "d", name: "Dov Harel", state: "waiting" }],
        },
        { id: "sign", title: "Signature", need: "one", people: [] },
      ]}
    />
  );
}
