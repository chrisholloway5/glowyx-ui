import { RepeatModeIcon, ShuffleToggleIcon } from "glowyx-ui";

export default function RepeatModeIconBasic() {
  return (
    <ul className="grid grid-cols-3 gap-6 text-center text-sm sm:grid-cols-5">
      {(["off", "all", "one"] as const).map((mode) => (
        <li key={mode} className="flex flex-col items-center gap-2">
          <RepeatModeIcon size={32} mode={mode} />
          Repeat {mode}
        </li>
      ))}
      {[false, true].map((on) => (
        <li key={String(on)} className="flex flex-col items-center gap-2">
          <ShuffleToggleIcon size={32} on={on} />
          Shuffle {on ? "on" : "off"}
        </li>
      ))}
    </ul>
  );
}
