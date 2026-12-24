import { Poll } from "glowyx-ui";

const picture = (sky: string, hill: string, near: string) => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <path fill={sky} d="M0 0h40v40H0z" />
    <path fill={hill} d="m0 28 13-13 10 9 7-6 10 9v13H0z" />
    <path fill={near} d="m0 34 14-6 12 5 14-5v12H0z" />
  </svg>
);

const covers = [
  { id: "dawn", label: "Dawn", votes: 210, media: picture("#fbd9c0", "#e79a7c", "#8f4a4a") },
  { id: "noon", label: "Noon", votes: 164, media: picture("#c4e1f7", "#7fb48a", "#3c7a56") },
  { id: "night", label: "Night", votes: 388, media: picture("#2b3160", "#4a4f8f", "#171a38") },
];

export default function PollPictures() {
  return (
    <Poll
      question="Which cover should the spring issue have?"
      options={covers}
      results="always"
      className="w-full max-w-md"
    />
  );
}
