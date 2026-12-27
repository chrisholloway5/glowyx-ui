import { CheckboxTree } from "glowyx-ui";

const rights = [
  {
    value: "content",
    label: "Content",
    children: [
      { value: "pages", label: "Write and change pages" },
      { value: "publish", label: "Publish pages" },
      { value: "media", label: "Upload pictures" },
    ],
  },
  {
    value: "site",
    label: "Site",
    children: [
      { value: "theme", label: "Change the theme" },
      { value: "domain", label: "Connect a domain" },
    ],
  },
];

export default function CheckboxTreeLocked() {
  return (
    <CheckboxTree
      readOnly
      aria-label="Rights of an editor"
      options={rights}
      value={["content", "theme"]}
      className="max-w-sm"
    />
  );
}
