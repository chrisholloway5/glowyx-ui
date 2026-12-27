/** What is past the end of each of these draws nothing: a space, a mark without a width, the room between letters. */
export default function SoundLineEnds() {
  return (
    <div dir="ltr" className="grid justify-items-start gap-4">
      <div className="w-[calc(13ch+12*0.75rem)] overflow-clip whitespace-nowrap font-mono tracking-[0.75rem]">
        4006381333931
      </div>
      <div className="h-[calc(8ch+7*0.75rem)] overflow-clip whitespace-nowrap font-mono leading-none tracking-[0.75rem] [writing-mode:vertical-rl]">
        73513537
      </div>
      <svg role="img" aria-label="Fresh every day" viewBox="0 0 128 128" className="size-32">
        <path id="sound-line-ends" fill="none" d="M64 16a48 48 0 1 1 0 96a48 48 0 1 1 0 -96" />
        <text fontSize="14" textLength="301" className="fill-current">
          <textPath href="#sound-line-ends" textLength="301">
            {"Fresh every day · Fresh every day ·\u00a0\u200b"}
          </textPath>
        </text>
      </svg>
    </div>
  );
}
