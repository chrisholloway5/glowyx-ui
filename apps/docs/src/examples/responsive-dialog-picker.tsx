"use client";

import {
  Button,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "glowyx-ui";
import { CheckIcon, MapPinIcon } from "lucide-react";
import { useState } from "react";

const stops = [
  "Harbour",
  "Fish market",
  "Old lighthouse",
  "Town hall",
  "Central station",
  "University library",
  "Botanical garden",
  "Hospital, main entrance",
  "Football ground",
  "Riverside",
  "Mill Lane",
  "Airport",
];

export default function ResponsiveDialogPicker() {
  const [from, setFrom] = useState("Harbour");
  return (
    <ResponsiveDialog>
      <ResponsiveDialogTrigger render={<Button variant="outline" />}>
        <MapPinIcon aria-hidden="true" />
        <span>From {from}</span>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent size="sm" scroll="body">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Where do you get on?</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <ul className="-mx-3 pb-3">
            {stops.map((stop) => (
              <li key={stop}>
                <ResponsiveDialogClose
                  render={<Button variant="ghost" size="lg" />}
                  className="w-full justify-between rounded-lg px-3 font-normal"
                  aria-pressed={stop === from}
                  onClick={() => setFrom(stop)}
                >
                  {stop}
                  {stop === from && <CheckIcon aria-hidden="true" className="text-primary" />}
                </ResponsiveDialogClose>
              </li>
            ))}
          </ul>
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
