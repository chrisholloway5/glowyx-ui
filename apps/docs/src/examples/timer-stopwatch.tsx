import { Timer, TimerDisplay, TimerLap, TimerLaps, TimerReset, TimerStart } from "glowyx-ui";

export default function TimerStopwatch() {
  return (
    <Timer aria-label="Stopwatch" interval="tenth">
      <TimerDisplay />
      <div className="flex flex-wrap justify-center gap-2">
        <TimerStart />
        <TimerLap />
        <TimerReset />
      </div>
      <TimerLaps />
    </Timer>
  );
}
