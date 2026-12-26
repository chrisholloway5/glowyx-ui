"use client";

import { Heading, NavList, NavListItem, NavListLink, RouteAnnouncer } from "glowyx-ui";
import { type ComponentProps, useState } from "react";

const letters = [
  { path: "/letters/1", from: "Olive Hartmann", text: "The boxes are here, all nine of them." },
  { path: "/letters/2", from: "Sam Okafor", text: "Can we meet an hour later on Friday?" },
  { path: "/letters/3", from: "Bea Lindqvist", text: "The kiln is free again from Monday on." },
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

export default function RouteAnnouncerSpokenOnly() {
  const [path, setPath] = useState("/letters/1");
  const [said, setSaid] = useState("");
  const letter = letters.find((each) => each.path === path);
  return (
    <div className="w-full max-w-xl overflow-hidden rounded-lg border border-border">
      {/* The focus stays in the list, so that people can go on to the next letter. */}
      <RouteAnnouncer
        path={path}
        focus="none"
        message={(title) => {
          setSaid(title);
          return title;
        }}
      />
      {/* The letter goes below the list where both have no room, also when the text is set larger. */}
      <div className="flex flex-wrap gap-5 p-3">
        <NavList label="Letters" path={path} className="min-w-0 flex-[1_1_13rem]">
          {letters.map((each) => (
            <NavListItem key={each.path}>
              <NavListLink href={each.path} render={<Link onFollow={setPath} />}>
                {each.from}
              </NavListLink>
            </NavListItem>
          ))}
        </NavList>
        <article className="grid min-w-0 flex-[999_1_14rem] content-start gap-2 px-3 py-2">
          <Heading level={1} size="title-md">
            {letter?.from}
          </Heading>
          <p>{letter?.text}</p>
        </article>
      </div>
      <p className="border-border border-t bg-muted px-5 py-2 font-mono text-muted-foreground text-xs">
        Read out: {said || "nothing yet"}
      </p>
    </div>
  );
}
