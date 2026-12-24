import { buttonVariants, ExpandingPanel, ExpandingPanelContent, ExpandingPanels } from "glowyx-ui";

const services = [
  {
    id: "repair",
    title: "Repairs",
    text: "A loose joint, a torn seat, a missing slat: most chairs are back with you in ten days.",
    link: "Bring a chair in",
  },
  {
    id: "made",
    title: "Made to measure",
    text: "Tables and benches for rooms with odd corners. We come and measure, and you choose the wood.",
    link: "Ask for a drawing",
  },
  {
    id: "classes",
    title: "Weekend classes",
    text: "Two days, six people, one stool each to take home. Tools and lunch are included.",
    link: "See the dates",
  },
];

export default function ExpandingPanelsServices() {
  return (
    <ExpandingPanels label="What we do" className="h-[26rem] sm:h-72" gap={12}>
      {services.map(({ id, title, text, link }) => (
        <ExpandingPanel key={id} value={id} title={title}>
          <ExpandingPanelContent>
            <p className="max-w-prose text-muted-foreground">{text}</p>
            <a href={`#${id}`} className={buttonVariants({ size: "sm", className: "mt-4" })}>
              {link}
            </a>
          </ExpandingPanelContent>
        </ExpandingPanel>
      ))}
    </ExpandingPanels>
  );
}
