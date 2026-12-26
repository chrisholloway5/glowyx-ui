import { LinkPreview, SamplePicture, type SampleScene } from "glowyx-ui";

const saved: {
  href: string;
  title: string;
  description: string;
  site: string;
  scene?: SampleScene;
}[] = [
  {
    href: "https://workshop.example/oiling-a-table",
    title: "Oiling a table so that it lasts",
    description: "Three thin coats, a day apart, and what to do about the rings of cups.",
    site: "The Slow Workshop",
    scene: "workshop",
  },
  {
    href: "https://streets.example/morning-markets",
    title: "Morning markets worth getting up for, and what to buy at each of them",
    description: "Eleven of them, all within an hour by train.",
    site: "Streets",
    scene: "street",
  },
  {
    href: "https://notes.example/2026/packing-list",
    title: "A packing list for four days",
    description: "One bag, no wheels, and nothing that needs ironing.",
    site: "Small Notes",
  },
];

export default function LinkPreviewCards() {
  return (
    <ul className="grid w-full max-w-3xl grid-cols-[repeat(auto-fit,minmax(min(14rem,100%),1fr))] gap-4">
      {saved.map(({ scene, ...page }) => (
        <li key={page.href}>
          <LinkPreview
            {...page}
            layout="card"
            className="h-full"
            image={scene && <SamplePicture scene={scene} label="" />}
          />
        </li>
      ))}
    </ul>
  );
}
