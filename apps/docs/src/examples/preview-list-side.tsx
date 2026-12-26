import { PreviewList, PreviewListItem } from "glowyx-ui";

// Drawings in the page's own code, so that nothing has to be loaded here. Yours are addresses.
const drawing = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><path fill="${ground}" d="M0 0h400v300H0z"/>${shapes}</svg>`)}`;

const dishes = [
  {
    name: "Sourdough with brown butter",
    course: "Bread",
    picture: drawing(
      "#e8d5b7",
      '<ellipse cx="200" cy="170" rx="130" ry="74" fill="#b06a2c"/><path stroke="#f0cf9a" stroke-width="12" stroke-linecap="round" d="M130 150l40 44M180 132l44 60M236 128l38 48"/>',
    ),
  },
  {
    name: "Tomato soup with basil",
    course: "Starter",
    picture: drawing(
      "#dbe4d3",
      '<circle cx="200" cy="150" r="108" fill="#fff"/><circle cx="200" cy="150" r="82" fill="#d9632e"/><path fill="#5f8a3c" d="M180 120q24-20 40 4-10 24-40-4zM206 164q26-10 34 14-20 16-34-14z"/>',
    ),
  },
  {
    name: "Mackerel from the harbour",
    course: "Main course",
    picture: drawing(
      "#c7dde4",
      '<path fill="#5d8093" d="M60 150q90-80 200-14l70-46q-16 60 0 120l-70-46Q150 230 60 150z"/><circle cx="110" cy="142" r="8" fill="#17303c"/><path stroke="#dfeef3" stroke-width="6" d="M160 118q18 32 0 66M200 114q18 36 0 72"/>',
    ),
  },
  {
    name: "Mountain cheese and quince",
    course: "Main course",
    picture: drawing(
      "#dcd9ea",
      '<path fill="#f2c94c" d="M60 190 300 90l40 100z"/><path fill="#dba92f" d="M60 190h280v50H60z"/><g fill="#c18f1c"><circle cx="150" cy="214" r="13"/><circle cx="238" cy="208" r="9"/><circle cx="280" cy="150" r="12"/></g>',
    ),
  },
  {
    name: "Pears in white wine",
    course: "Dessert",
    picture: drawing(
      "#f3e3c8",
      '<path fill="#a9b84a" d="M130 90q30 0 34 50 36 30 20 74-20 34-54 34t-54-34q-16-44 20-74 4-50 34-50zM270 104q26 0 30 44 30 26 18 64-18 30-48 30t-48-30q-12-38 18-64 4-44 30-44z"/><path stroke="#6b4a2b" stroke-width="7" stroke-linecap="round" d="M130 92l8-28M270 106l-8-26"/>',
    ),
  },
  {
    name: "Smoked black tea",
    course: "To finish",
    picture: drawing(
      "#e3d3dd",
      '<path fill="#fff" d="M100 120h170v50q0 70-85 70t-85-70z"/><path fill="none" stroke="#fff" stroke-width="16" d="M270 136h24q22 0 22 26t-26 26h-24"/><ellipse cx="185" cy="122" rx="85" ry="16" fill="#9c5a2e"/><path fill="none" stroke="#b58fa6" stroke-width="7" stroke-linecap="round" d="M160 90q-12-18 0-34M206 90q-12-18 0-34"/>',
    ),
  },
];

export default function PreviewListSide() {
  return (
    <PreviewList aria-label="The menu" place="side" width={340} ratio={1}>
      {dishes.map(({ name, course, picture }) => (
        <PreviewListItem
          key={name}
          href={`#${name.toLowerCase().replaceAll(" ", "-")}`}
          // biome-ignore lint/performance/noImgElement: a framework's image component fits here too.
          preview={<img src={picture} alt="" />}
        >
          {name}
          <span className="text-base text-muted-foreground">{course}</span>
        </PreviewListItem>
      ))}
    </PreviewList>
  );
}
