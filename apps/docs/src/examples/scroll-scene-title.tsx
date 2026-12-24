import { ScrollBox, ScrollScene, ScrollSceneStage } from "glowyx-ui";

export default function ScrollSceneTitle() {
  return (
    // A page needs no such box: the scene then fills the window.
    <ScrollBox
      axis="y"
      label="The night crossing"
      className="h-96 w-full rounded-lg border border-border bg-card text-card-foreground [--glowyx-sticky-top:0px]"
    >
      <p className="px-6 py-10 text-center text-muted-foreground">Scroll down in this box.</p>
      <ScrollScene length={1.5} aria-labelledby="crossing">
        <ScrollSceneStage className="items-center px-6">
          <h4 id="crossing" className="text-center font-semibold text-4xl tracking-tight">
            {/* Both words begin in the middle, and make room for the picture. */}
            <span className="block translate-y-[calc((1-var(--scene))*6.25rem)]">
              Leave at dusk,
            </span>
            <svg
              viewBox="0 0 320 176"
              preserveAspectRatio="xMidYMid slice"
              role="img"
              aria-label="A ferry on a calm sea, with the sun going down behind it"
              className="mx-auto my-3 block h-44 w-80 max-w-full rounded-lg [clip-path:inset(calc((1-var(--scene))*50%)_0_round_0.5rem)]"
            >
              <path fill="var(--glow-1)" d="M0 0h320v176H0z" />
              <path fill="var(--glow-2)" opacity="0.55" d="M0 62h320v50H0z" />
              <circle cx="222" cy="108" r="30" fill="var(--glow-3)" />
              <path fill="#1b1f4b" d="M0 110h320v66H0z" />
              <path fill="#fff" d="M84 92h70l8-14h18l4 14h22l-14 22H98z" />
              <path
                stroke="var(--glow-3)"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.7"
                d="M200 126h46M210 140h30M216 154h16"
              />
            </svg>
            <span className="block translate-y-[calc((var(--scene)-1)*6.25rem)]">
              wake in port.
            </span>
          </h4>
        </ScrollSceneStage>
      </ScrollScene>
      <p className="px-6 py-16 text-center text-muted-foreground">
        The boat goes every evening at nine, from the first of April.
      </p>
    </ScrollBox>
  );
}
