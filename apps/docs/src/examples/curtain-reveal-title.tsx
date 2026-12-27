import {
  CurtainReveal,
  CurtainRevealBack,
  CurtainRevealFront,
  Link,
  SamplePicture,
  ScrollBox,
} from "glowyx-ui";

const days = [
  { day: "Monday", text: "The nets are mended on the quay. Anybody may sit down and help." },
  { day: "Wednesday", text: "Market, from six until the fish is gone." },
  { day: "Friday", text: "The choir sings in the boathouse, because the church is too small." },
  { day: "Sunday", text: "Nothing at all. It is written on the notice board, too." },
];

export default function CurtainRevealTitle() {
  return (
    <ScrollBox
      axis="y"
      label="A page that slides over its title"
      className="h-[28rem] w-full rounded-lg border border-border [--glowyx-sticky-top:0px]"
    >
      <CurtainReveal at="top">
        <CurtainRevealBack
          render={<header />}
          className="dark relative isolate flex min-h-80 flex-col justify-center gap-3 overflow-clip bg-background px-6 text-center text-foreground"
        >
          <SamplePicture
            scene="hills"
            label=""
            className="absolute inset-0 -z-1 size-full opacity-50"
          />
          <h4 className="text-balance font-semibold text-4xl tracking-tight sm:text-5xl">
            Four days in the village
          </h4>
          <p className="text-lg">Scroll down in this box.</p>
        </CurtainRevealBack>
        <CurtainRevealFront>
          <ul className="mx-auto flex max-w-xl flex-col gap-8 px-6 pt-14 pb-16">
            {days.map(({ day, text }) => (
              <li key={day} className="flex flex-col gap-1">
                <h5 className="font-semibold text-xl">{day}</h5>
                <p className="text-muted-foreground">{text}</p>
              </li>
            ))}
            <li>
              <Link href="#calendar">The whole calendar</Link>
            </li>
          </ul>
        </CurtainRevealFront>
      </CurtainReveal>
    </ScrollBox>
  );
}
