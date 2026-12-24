"use client";

import {
  Button,
  DirectionProvider,
  Slider,
  SliderLabel,
  SliderValue,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "glowyx-ui";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { arabicFont } from "./arabic-font";

/** What to try, by what is set: the page, then the keys. */
const tries = {
  both: "Both are set. Choose a tab and press the left arrow key: the choice goes left.",
  page: "It looks the same without the provider. But press the left arrow key again: the choice goes right.",
  keys: "The keys are ready for Arabic, and the page still runs from left to right.",
  none: "Neither is set: a page from left to right, with Arabic words in it.",
};

/** A small page in Arabic, and the two settings that the guide is about. */
export function DirectionPanel() {
  const [page, setPage] = useState(true);
  const [keys, setKeys] = useState(true);
  const said = tries[page && keys ? "both" : page ? "page" : keys ? "keys" : "none"];
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <DirectionProvider direction={keys ? "rtl" : "ltr"}>
        <div
          lang="ar"
          dir={page ? "rtl" : "ltr"}
          style={arabicFont}
          className="flex min-h-64 flex-col items-stretch justify-center gap-6 bg-card p-4 sm:px-16 sm:py-6"
        >
          <Tabs defaultValue="week">
            <TabsList aria-label="المدة">
              <TabsTrigger value="day">اليوم</TabsTrigger>
              <TabsTrigger value="week">الأسبوع</TabsTrigger>
              <TabsTrigger value="month">الشهر</TabsTrigger>
            </TabsList>
            <TabsContent value="day">طلبان اليوم</TabsContent>
            <TabsContent value="week">تسعة طلبات هذا الأسبوع</TabsContent>
            <TabsContent value="month">أربعون طلبًا هذا الشهر</TabsContent>
          </Tabs>
          <Slider defaultValue={30}>
            <SliderLabel>مستوى الصوت</SliderLabel>
            <SliderValue />
          </Slider>
          <Button className="self-start">
            التالي
            <ArrowRight aria-hidden="true" className="rtl:-scale-x-100" />
          </Button>
        </div>
      </DirectionProvider>
      <div
        data-needs-script=""
        className="flex flex-col gap-3 border-border border-t bg-muted/50 p-4 text-sm sm:px-6"
      >
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          {(
            [
              ['dir="rtl"', page, setPage],
              ["DirectionProvider", keys, setKeys],
            ] as const
          ).map(([name, on, set]) => (
            <span key={name} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <Switch aria-label={name} className="shrink-0" checked={on} onCheckedChange={set} />
              <code aria-hidden="true" className="min-w-0 wrap-anywhere font-mono text-code">
                {name}
              </code>
            </span>
          ))}
        </div>
        <p role="status" className="text-pretty leading-6">
          {said}
        </p>
      </div>
    </div>
  );
}
