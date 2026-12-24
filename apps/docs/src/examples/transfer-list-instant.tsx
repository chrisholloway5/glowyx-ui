import { TransferList } from "glowyx-ui";

const topics = [
  { value: "accessibility", label: "Accessibility" },
  { value: "animation", label: "Animation" },
  { value: "charts", label: "Charts" },
  { value: "forms", label: "Forms" },
  { value: "performance", label: "Performance" },
  { value: "testing", label: "Testing" },
];

export default function TopicsOfANewsletter() {
  return (
    <TransferList
      aria-label="Topics of your newsletter"
      items={topics}
      titles={["Topics", "Your newsletter"]}
      defaultValue={["charts"]}
      actions="instant"
      height="14rem"
      className="max-w-lg"
    />
  );
}
