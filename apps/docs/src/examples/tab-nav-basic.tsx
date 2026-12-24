"use client";

import { TabNav, TabNavLink } from "glowyx-ui";

export default function TabNavBasic() {
  return (
    <div className="w-full max-w-xl">
      <h3 className="mb-2 font-semibold text-xl">Lighthouse</h3>
      {/* In an app, path is the address of the page: usePathname() in Next.js, for example. */}
      <TabNav label="Lighthouse" path="/lighthouse/activity">
        <TabNavLink href="/lighthouse">Overview</TabNavLink>
        <TabNavLink href="/lighthouse/activity">Activity</TabNavLink>
        <TabNavLink href="/lighthouse/files">Files</TabNavLink>
        <TabNavLink href="/lighthouse/settings">Settings</TabNavLink>
      </TabNav>
    </div>
  );
}
