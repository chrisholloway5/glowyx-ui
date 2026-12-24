import { TabNav, TabNavCount, TabNavLink } from "glowyx-ui";
import { CircleCheck, CircleDot, Inbox } from "lucide-react";

export default function TabNavCounts() {
  return (
    <TabNav label="Requests" path="/requests/open" variant="pill">
      <TabNavLink href="/requests/open" icon={<CircleDot />}>
        Open
        <TabNavCount value={12} />
      </TabNavLink>
      <TabNavLink href="/requests/closed" icon={<CircleCheck />}>
        Closed
        <TabNavCount value={1482} />
      </TabNavLink>
      <TabNavLink href="/requests/mine" icon={<Inbox />}>
        Yours
        <TabNavCount value={0} />
      </TabNavLink>
    </TabNav>
  );
}
