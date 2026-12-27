import { MoodFaceIcon } from "glowyx-ui";

const moods = ["Very bad", "Bad", "All right", "Good", "Very good"];

export default function MoodFaceIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {moods.map((words, index) => (
        <li key={words} className="flex items-center gap-2">
          <MoodFaceIcon value={index} max={moods.length - 1} />
          {words}
        </li>
      ))}
    </ul>
  );
}
