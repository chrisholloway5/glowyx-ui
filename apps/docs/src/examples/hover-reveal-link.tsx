import { HoverReveal, HoverRevealContent, HoverRevealMedia } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/terraces.jpg". */
const terraces = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="560"><path fill="#f7e3c0" d="M0 0h1000v560H0z"/><circle cx="730" cy="150" r="58" fill="#fff6df"/><path fill="#b8cdb0" d="M0 250c180-90 330-70 500-10s330 40 500-40v360H0z"/><path fill="#8fb08a" d="M0 330c200-70 380-40 560 0s300 20 440-40v270H0z"/><path fill="#5f8a66" d="M0 410c220-60 400-20 600 10s280 10 400-30v170H0z"/><path fill="#3f6650" d="M0 490c260-40 460 0 640 10s260 0 360-20v80H0z"/><path fill="none" stroke="#f7e3c0" stroke-width="5" opacity=".6" d="M0 370c200-60 380-30 560 5s300 15 440-35M0 450c220-50 400-15 600 10s280 10 400-25"/></svg>',
)}`;

export default function HoverRevealLink() {
  return (
    <HoverReveal from="start" render={<a href="#terraces" />} className="max-w-xl sm:aspect-video">
      <HoverRevealMedia>
        <img src={terraces} alt="" />
      </HoverRevealMedia>
      <HoverRevealContent>
        <span className="block font-medium text-base">Four days on the tea terraces</span>
        <span className="mt-1 block">Village to village on foot, and the bags go by cart.</span>
      </HoverRevealContent>
    </HoverReveal>
  );
}
