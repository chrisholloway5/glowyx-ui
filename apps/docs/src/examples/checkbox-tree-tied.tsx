import { CheckboxTree } from "glowyx-ui";

const rights = [
  {
    value: "files",
    label: "Files",
    children: [
      { value: "files.see", label: "See files" },
      { value: "files.edit", label: "Edit files" },
      { value: "files.share", label: "Share files outside the team" },
    ],
  },
];

export default function CheckboxTreeTied() {
  return (
    <CheckboxTree
      aria-label="What guests may do"
      options={rights}
      requires={{ "files.edit": "files.see", "files.share": "files.see" }}
      expandable={false}
      className="max-w-sm"
    />
  );
}
