import { Poll } from "glowyx-ui";

const days = [
  { id: "wed", label: "Wednesday, 6 pm", votes: 18 },
  { id: "thu", label: "Thursday, 7 pm", votes: 34 },
  { id: "fri", label: "Friday, 6 pm", votes: 29 },
];

export default function PollBasic() {
  return (
    <Poll
      question="Which evening suits you for the street party meeting?"
      options={days}
      className="w-full max-w-md"
    />
  );
}
