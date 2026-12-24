import { ResponseComparison, ResponseComparisonItem } from "glowyx-ui";

const lines = (count: number, word: string) =>
  Array.from({ length: count }, (_, index) => `${word} ${index + 1}`).map((line) => (
    <p key={line}>{line}</p>
  ));

const answers = [
  <ResponseComparisonItem key="a" value="nova" label="Nova 3" meta="3.1 s">
    {lines(60, "First")}
  </ResponseComparisonItem>,
  <ResponseComparisonItem key="b" value="atlas" label="Atlas Mini" status="error">
    {lines(30, "Second")}
  </ResponseComparisonItem>,
];

export const Free = () => <ResponseComparison>{answers}</ResponseComparison>;

export const Together = () => <ResponseComparison syncScroll>{answers}</ResponseComparison>;

export const Four = () => (
  <ResponseComparison layout="columns">
    {["Nova 3", "Atlas Mini", "Juniper Large", "Oriole"].map((name) => (
      <ResponseComparisonItem key={name} value={name} label={name}>
        {lines(40, name)}
      </ResponseComparisonItem>
    ))}
  </ResponseComparison>
);

export const LongName = () => (
  <ResponseComparison>
    <ResponseComparisonItem value="a" label="Donaudampfschifffahrtsgesellschaftskapitänsmütze">
      Yes.
    </ResponseComparisonItem>
    <ResponseComparisonItem value="b" label="Nova 3">
      No.
    </ResponseComparisonItem>
  </ResponseComparison>
);
