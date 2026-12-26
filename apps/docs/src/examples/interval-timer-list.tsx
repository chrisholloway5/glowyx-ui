import { type IntervalTimerPhase, IntervalTimerPlan } from "glowyx-ui";

const work = (seconds: number): IntervalTimerPhase => ({
  id: "work",
  label: "Work",
  seconds,
  tone: "brand",
});
const rest = (seconds: number): IntervalTimerPhase => ({ id: "rest", label: "Rest", seconds });

const workouts = [
  { name: "Short and sharp", rounds: 8, phases: [work(20), rest(10)] },
  { name: "Hill repeats", rounds: 5, phases: [work(60), rest(120)] },
  { name: "Pyramid", rounds: 1, phases: [work(30), rest(30), work(60), rest(60), work(30)] },
];

export default function IntervalTimerList() {
  return (
    <ul className="m-0 flex w-full max-w-sm list-none flex-col gap-5 p-0">
      {workouts.map(({ name, rounds, phases }) => (
        <li key={name} className="flex flex-col gap-2">
          <span className="font-medium text-sm">{name}</span>
          <IntervalTimerPlan phases={phases} rounds={rounds} />
        </li>
      ))}
    </ul>
  );
}
