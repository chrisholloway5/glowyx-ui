import { ExamNavigator, type ExamNavigatorProps } from "glowyx-ui";
import { useState } from "react";

const items = Array.from({ length: 40 }, (_, index) => ({
  id: `q${index + 1}`,
  status: index < 20 ? ("answered" as const) : ("open" as const),
  flagged: index === 7 || index === 30,
}));

function Made({
  width = 360,
  rtl,
  ...props
}: Partial<ExamNavigatorProps> & { width?: number; rtl?: boolean }) {
  const [value, setValue] = useState("q1");
  return (
    <div dir={rtl ? "rtl" : undefined} style={{ width, padding: 10 }}>
      <ExamNavigator items={items} value={value} onValueChange={setValue} {...props} />
      <output>{value}</output>
    </div>
  );
}

export const Grid = () => <Made />;

export const Row = () => <Made layout="row" />;

export const RowRtl = () => <Made layout="row" rtl />;

export const Narrow = () => (
  <Made
    width={220}
    onFlagChange={() => {}}
    items={[
      { id: "q1", section: "Listening to a talk about boats, part two" },
      {
        id: "q2",
        section: "Donaudampfschifffahrtsgesellschaft",
        label: "Oberflächenbeschichtungszusammensetzung",
      },
      ...items.slice(2),
    ]}
  />
);
