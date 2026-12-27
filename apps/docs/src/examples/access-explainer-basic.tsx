import { AccessExplainer } from "glowyx-ui";

export default function AccessExplainerBasic() {
  return (
    <AccessExplainer
      person={{ id: "mara", name: "Mara Lund" }}
      thing={{ name: "Payroll", kind: "folder" }}
      right="open"
      result="allowed"
      steps={[
        {
          id: "member",
          text: "Mara is a member of Finance",
          source: { kind: "group", label: "Finance" },
          effect: "allow",
        },
        {
          id: "role",
          text: "Finance has the role Reader on Payroll",
          source: { kind: "role", label: "Reader" },
          effect: "allow",
          decides: true,
          until: "2027-05-03",
        },
      ]}
      locale="en-US"
    />
  );
}
