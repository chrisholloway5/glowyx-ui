import { NextLink, PreviousLink, PreviousNext } from "glowyx-ui";

const chapters = [
  { href: "#one", title: "The house by the weir" },
  { href: "#two", title: "What the miller heard" },
  { href: "#three", title: "High water" },
];

export default function PreviousNextOnlyNext() {
  const page = 0;
  const previous = chapters[page - 1];
  const next = chapters[page + 1];
  return (
    <PreviousNext label="Chapters" variant="plain" className="max-w-2xl">
      {previous && <PreviousLink {...previous} />}
      {next && <NextLink {...next} label="Next chapter" />}
    </PreviousNext>
  );
}
