"use client";

import {
  DateSettingsProvider,
  RouteAnnouncer,
  SidebarProvider,
  SkipLink,
  Toaster,
} from "glowyx-ui";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { site } from "@/content/site";
import { AppSidebar } from "./sidebar";

/** The desk round every page: the conversations beside it, and the sheet that the page brings. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <DateSettingsProvider locale={site.locale}>
      <SkipLink />
      <SidebarProvider className="min-h-dvh bg-desk! print:min-h-0">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </SidebarProvider>
      <Toaster />
      <RouteAnnouncer path={usePathname()} focus="none" />
    </DateSettingsProvider>
  );
}
