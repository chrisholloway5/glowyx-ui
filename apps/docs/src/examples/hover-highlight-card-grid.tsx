import { HoverHighlight, HoverHighlightItem } from "glowyx-ui";

const guides = [
  { title: "Get started", text: "Install the package and draw a first button." },
  { title: "Theming", text: "Change the colours, corners and fonts in one file." },
  { title: "Forms", text: "Check what people type, and tell them what is wrong." },
  { title: "Charts", text: "Turn rows of numbers into something people can read." },
  { title: "Motion", text: "Let things move, and give people a way to stop them." },
  { title: "Accessibility", text: "What each part does for keyboards and screen readers." },
];

export default function HoverHighlightCardGrid() {
  return (
    <HoverHighlight className="w-full">
      <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map(({ title, text }) => (
          <li key={title}>
            <HoverHighlightItem
              value={title}
              render={
                <a
                  href={`#${title.toLowerCase().replace(" ", "-")}`}
                  className="block h-full rounded-xl p-4 text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  <span className="mb-1 block font-medium">{title}</span>
                  <span className="text-muted-foreground">{text}</span>
                </a>
              }
            />
          </li>
        ))}
      </ul>
    </HoverHighlight>
  );
}
