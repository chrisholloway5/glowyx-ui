import { SaveClash } from "glowyx-ui";

const long = "Averyveryveryveryveryverylongwordwithoutanyspaceatallinitwhatsoever";

export function Narrow() {
  return (
    <div style={{ width: 280 }}>
      <SaveClash
        their={{ name: "Ben" }}
        fields={[
          { name: "a", label: "Title", base: "Plan", mine: long, theirs: "Short" },
          { name: "b", label: "Owner", base: "Ana", mine: "Mia", theirs: "Ben" },
        ]}
        onResolve={() => {}}
      />
    </div>
  );
}
