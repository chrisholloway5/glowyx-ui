import type { MuteStripLabels, MuteWindowLabels } from "../components/ui/mute-window.js";

/** The English words of Mute Window. */
export const muteWindowWords: MuteWindowLabels = {
  title: "Mute alarms",
  length: "For how long",
  lengthName: (minutes) => {
    const days = Math.floor(minutes / 1440);
    const parts = [
      days > 0 && `${days} ${days === 1 ? "day" : "days"}`,
      minutes % 1440 >= 60 && `${Math.floor((minutes % 1440) / 60)} h`,
      minutes % 60 > 0 && `${minutes % 60} min`,
    ];
    return parts.filter(Boolean).join(" ");
  },
  from: "From (empty for now)",
  reason: "Why",
  exceptCritical: "Critical ones still ring",
  preview: (total, critical) =>
    `Yesterday it would have kept quiet ${total} ${total === "1" ? "alarm" : "alarms"}, ${critical} of them critical`,
  mute: "Mute",
  cancel: "Cancel",
  noReason: "Say why",
  tooLong: (hours) => `At most ${hours} ${hours === "1" ? "hour" : "hours"}`,
  past: "Choose a time that is still to come",
  failed: "That didn’t work. Try again.",
};

/** The English words of Mute Strip. */
export const muteStripWords: MuteStripLabels = {
  planned: (time) => `Quiet from ${time}`,
  running: (time) => `Quiet until ${time}`,
  soon: (minutes) => `Ends in ${minutes} min`,
  over: "Alarms ring again",
  end: "End",
  extend: (minutes) => `${minutes} min longer`,
  failed: "That didn’t work. Try again.",
};
