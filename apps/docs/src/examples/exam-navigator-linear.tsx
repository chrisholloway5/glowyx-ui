import { ExamNavigator, type ExamNavigatorItem } from "glowyx-ui";

const items: ExamNavigatorItem[] = Array.from({ length: 12 }, (_, index) => ({
  id: `q${index + 1}`,
  status: index < 5 && index !== 2 ? "answered" : "open",
}));

export default function ExamNavigatorLinear() {
  return <ExamNavigator className="max-w-sm" linear items={items} defaultValue="q6" />;
}
