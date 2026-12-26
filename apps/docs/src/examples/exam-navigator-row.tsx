import { ExamNavigator, type ExamNavigatorItem } from "glowyx-ui";

const items: ExamNavigatorItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: `q${index + 1}`,
  status: index < 22 ? "answered" : "open",
  flagged: index === 17,
}));

export default function ExamNavigatorRow() {
  return <ExamNavigator className="max-w-md" layout="row" items={items} defaultValue="q23" />;
}
