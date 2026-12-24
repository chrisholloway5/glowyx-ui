import { Separator, SeparatorLabel } from "glowyx-ui";

const days = [
  {
    day: "Yesterday",
    messages: [
      { from: "Maya", text: "The new packaging is here. It looks great." },
      { from: "Tom", text: "Good. Can you bring one to the meeting?" },
    ],
  },
  { day: "Today", messages: [{ from: "Maya", text: "It's on your desk." }] },
];

export default function LabelledSeparatorDate() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 text-sm">
      {days.map(({ day, messages }) => (
        <div key={day} className="flex flex-col gap-3">
          <Separator variant="fade" className="text-xs">
            <SeparatorLabel render={<h3 />}>{day}</SeparatorLabel>
          </Separator>
          {messages.map(({ from, text }) => (
            <p key={text}>
              <span className="block font-medium">{from}</span>
              {text}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}
