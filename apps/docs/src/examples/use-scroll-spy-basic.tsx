"use client";

import { useScrollSpy } from "glowyx-ui";

const sections = [
  {
    id: "hire-booking",
    title: "Booking",
    text: [
      "Book a bike up to three months ahead, by the hour or by the day. You choose the size when you book, and we set the saddle when you arrive.",
      "A booking is held for thirty minutes after its start. If you are running late, call the shop and we will keep the bike for you until we close.",
      "Groups of six or more get a guide for the first hour. Tell us two days before, so that we can plan for it.",
    ],
  },
  {
    id: "hire-collecting",
    title: "Collecting your bike",
    text: [
      "Bring a photo ID and the card you paid with. We go through the brakes, the gears and the lock together, which takes about ten minutes.",
      "Helmets, lights and a repair kit come with every bike. Child seats and panniers are free too, while we have them.",
    ],
  },
  {
    id: "hire-riding",
    title: "On the road",
    text: [
      "Lock the bike through the frame whenever you leave it. It is insured against theft as long as the lock was used.",
      "A flat tyre or a broken chain is ours to mend. Call the number on the frame, and we come to you anywhere on the island within an hour.",
      "Please stay off the beach. Salt and sand ruin the bearings, and cleaning them costs more than a day's hire.",
    ],
  },
  {
    id: "hire-returning",
    title: "Returning",
    text: ["Bring the bike back by six. After that, use the locked rack by the door."],
  },
  { id: "hire-help", title: "Help", text: ["Call the shop from eight until seven, any day."] },
];
const ids = sections.map(({ id }) => id);

export default function UseScrollSpyBasic() {
  const { active } = useScrollSpy({ ids });
  return (
    <div className="@container w-full max-w-2xl">
      <div className="grid items-start gap-8 @lg:grid-cols-[11rem_minmax(0,1fr)]">
        <nav aria-label="Hiring a bike" className="@lg:sticky @lg:top-20">
          <ul className="border-border border-s text-sm">
            {sections.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={active === id ? "location" : undefined}
                  className="-ms-px block rounded-e-md border-transparent border-s-2 py-1.5 ps-4 pe-2 text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring aria-[current=location]:border-primary aria-[current=location]:text-foreground forced-colors:border-[Canvas] forced-colors:aria-[current=location]:border-[Highlight]"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex min-w-0 flex-col gap-10">
          {sections.map(({ id, title, text }) => (
            <section
              key={id}
              id={id}
              aria-labelledby={`${id}-title`}
              className="flex flex-col gap-3"
            >
              <h3 id={`${id}-title`} className="font-semibold text-lg">
                {title}
              </h3>
              {text.map((paragraph) => (
                <p key={paragraph} className="text-muted-foreground leading-7">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
