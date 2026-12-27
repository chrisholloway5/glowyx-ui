import type { MuteStripLabels, MuteWindowLabels } from "../components/ui/mute-window.js";

/** The English words of Mute Window. */
export const muteWindowWords: MuteWindowLabels = {
  title: "Mute alarms",
  length: "For how long",
  lengthName: (minutes) =>
    minutes < 60
      ? `${minutes} min`
      : minutes < 1440
        ? `${minutes / 60} h`
        : minutes === 1440
          ? "1 day"
          : `${minutes / 1440} days`,
  from: "From (empty for now)",
  reason: "Why",
  exceptCritical: "Critical ones still ring",
  preview: (total, critical) =>
    `Yesterday it would have kept quiet ${total} alarms, ${critical} of them critical`,
  mute: "Mute",
  cancel: "Cancel",
  noReason: "Say why",
  tooLong: (hours) => `At most ${hours} hours`,
  past: "Choose a time that is still to come",
  failed: "That didn’t work. Try again.",
};

/** The English words of Mute Strip. */
export const muteStripWords: MuteStripLabels = {
  planned: (time) => `Quiet from ${time}`,
  running: (time) => `Quiet until ${time}`,
  soon: (minutes) => `Ends in ${minutes} min`,
  end: "End",
  extend: (minutes) => `${minutes} min longer`,
  failed: "That didn’t work. Try again.",
};
