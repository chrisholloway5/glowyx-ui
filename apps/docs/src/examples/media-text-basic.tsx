import { MediaText } from "glowyx-ui";

/**
 * The edge of a stack of coloured paper, drawn here so that nothing has to be loaded. Yours is a file:
 * image="/paper.jpg".
 */
const colors = ["#2b55e6", "#4a4ed8", "#5a49df", "#d9482f", "#e2653f", "#b8392b"];
const sheets = Array.from(
  { length: 24 },
  (_, i) =>
    `<path fill="${colors[i % 6]}" d="M0 ${i * 28 - 90}q150-${90 - i * 3} 330 10t320 20 560-${40 + (i % 5) * 9}V900H0z"/>`,
);
const paper = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 500">${sheets.join("")}</svg>`,
)}`;

export default function MediaTextBasic() {
  return (
    <MediaText
      image={paper}
      render={<p />}
      className="font-black text-6xl leading-none tracking-tight sm:text-8xl"
    >
      Origami
    </MediaText>
  );
}
