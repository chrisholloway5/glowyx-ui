"use client";

import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
} from "glowyx-ui";
import { type ComponentProps, useState } from "react";

const pages = [
  { step: "dates", title: "Dates", href: "/booking/dates" },
  { step: "room", title: "Room", href: "/booking/room" },
  { step: "guests", title: "Guests", href: "/booking/guests" },
];

/** Stands for your router's link, such as the one from next/link. */
function Link({
  href = "",
  onFollow,
  ...props
}: ComponentProps<"a"> & { onFollow: (href: string) => void }) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onFollow(href);
      }}
    />
  );
}

export default function StepperLinks() {
  const [path, setPath] = useState("/booking/room");
  return (
    <Stepper
      steps={pages.map(({ step }) => step)}
      value={pages.find(({ href }) => href === path)?.step}
      linear
      narrow="vertical"
      label="Booking"
      className="max-w-md"
    >
      <StepperList>
        {pages.map(({ step, title, href }) => (
          <StepperItem key={step} value={step}>
            <StepperTrigger render={<Link href={href} onFollow={setPath} />}>
              <StepperIndicator />
              <StepperTitle>{title}</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  );
}
