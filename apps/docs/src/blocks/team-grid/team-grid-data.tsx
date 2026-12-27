import { type Person, SamplePortrait } from "glowyx-ui";

export const text = {
  title: "Eight people, one long bench",
  description:
    "Whoever draws your kitchen also stands beside you when it goes in. You have all their names from the first day.",
};

/**
 * Everybody, by the alphabet: a ranking says things that nobody asked. `picture` is the address of a photo,
 * and `focalPoint` says where the face is in it. With `href` the name leads to a page about them.
 */
export const people: readonly Person[] = [
  { id: "ada", name: "Ada Berg", role: "Drawings", picture: <SamplePortrait seed={1} /> },
  {
    id: "bo",
    name: "Bo Ek",
    role: "Second year of learning",
    picture: <SamplePortrait seed={12} />,
  },
  {
    id: "jaspreet",
    name: "Jaspreet Virk",
    role: "Timber, and who sells it",
    picture: <SamplePortrait seed={10} />,
  },
  {
    id: "kwabena",
    name: "Kwabena Asiedu",
    role: "Joints and drawers",
    picture: <SamplePortrait seed={4} />,
  },
  {
    id: "layla",
    name: "Layla Haddadin",
    role: "Prices and dates",
    picture: <SamplePortrait seed={3} />,
  },
  { id: "linh", name: "Linh Đặng", role: "Oils and lacquer", picture: <SamplePortrait seed={7} /> },
  {
    id: "rosalind",
    name: "Rosalind Pickersgill",
    role: "Founder, still at the saw",
    picture: <SamplePortrait seed={9} />,
  },
  {
    id: "tendai",
    name: "Tendai Muroyi",
    role: "Fits it at your home",
    picture: <SamplePortrait seed={6} />,
  },
];
