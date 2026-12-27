import { WorkspaceSwitcher, WorkspaceSwitcherContent, WorkspaceSwitcherTrigger } from "glowyx-ui";

const teams = [
  { id: "harbour", name: "Harbour Team", detail: "12 people" },
  { id: "lakeside", name: "Lakeside Clinic", detail: "38 people" },
  { id: "night", name: "Night Shift", detail: "5 people" },
];

export default function WorkspaceSwitcherBasic() {
  return (
    <div className="w-full max-w-64">
      <WorkspaceSwitcher items={teams} defaultValue="harbour">
        <WorkspaceSwitcherTrigger />
        <WorkspaceSwitcherContent />
      </WorkspaceSwitcher>
    </div>
  );
}
