import { TaskList } from "glowyx-ui";

export default function TaskListBasic() {
  return (
    <TaskList
      className="max-w-xl"
      items={[
        { id: "contact", title: "Contact details", href: "#contact", status: "done" },
        { id: "group", title: "Your group", href: "#group", status: "done" },
        {
          id: "plan",
          title: "What you want to do",
          href: "#plan",
          hint: "Two pages at most",
          status: "started",
        },
        {
          id: "costs",
          title: "What it will cost",
          href: "#costs",
          hint: "Have your quotes at hand",
        },
        { id: "bank", title: "Bank account", href: "#bank" },
      ]}
    />
  );
}
