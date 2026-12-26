"use client";

import {
  Button,
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  ResponsivePopoverHeader,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
} from "glowyx-ui";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useState } from "react";

const shelves = ["To read", "Reading", "Finished", "Given up"];

export default function ResponsivePopoverPicker() {
  const [shelf, setShelf] = useState("To read");
  return (
    <ResponsivePopover>
      <ResponsivePopoverTrigger render={<Button />}>
        <span>{shelf}</span>
        <ChevronDownIcon aria-hidden="true" />
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent size="sm" align="start">
        <ResponsivePopoverHeader>
          <ResponsivePopoverTitle>Put it on a shelf</ResponsivePopoverTitle>
        </ResponsivePopoverHeader>
        <ResponsivePopoverBody>
          <ul className="-mx-2">
            {shelves.map((each) => (
              <li key={each}>
                <ResponsivePopoverClose
                  render={<Button variant="ghost" size="sm" />}
                  className="w-full justify-between rounded-md px-2 font-normal in-data-[mode=sheet]:min-h-12 in-data-[mode=sheet]:text-base"
                  aria-pressed={each === shelf}
                  onClick={() => setShelf(each)}
                >
                  {each}
                  {each === shelf && <CheckIcon aria-hidden="true" className="text-primary" />}
                </ResponsivePopoverClose>
              </li>
            ))}
          </ul>
        </ResponsivePopoverBody>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
