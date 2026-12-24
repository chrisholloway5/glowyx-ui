"use client";

import {
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailList,
  SkeletonText,
} from "glowyx-ui";
import { type ComponentProps, useEffect, useState } from "react";

const people = [
  { href: "/crew/anna", name: "Anna Lind", task: "Navigation" },
  { href: "/crew/tomas", name: "Tomas Berg", task: "Engine and tools" },
  { href: "/crew/yara", name: "Yara Haddad", task: "Galley and stores" },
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

export default function ListDetailRouter() {
  const [path, setPath] = useState("/crew/anna");
  const person = people.find(({ href }) => href === path);

  // Stands for your server, which takes a moment for each page.
  const [loaded, setLoaded] = useState(path);
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(path), 600);
    return () => clearTimeout(timer);
  }, [path]);
  const loading = loaded !== path;

  return (
    <div className="h-72 w-full max-w-3xl overflow-hidden rounded-lg border border-border">
      <ListDetail open={person !== undefined} listWidth="14rem" narrowBelow="sm">
        <ListDetailList label="Crew">
          <ul className="p-1.5 text-sm">
            {people.map(({ href, name }) => (
              <li key={href}>
                <Link
                  href={href}
                  onFollow={setPath}
                  aria-current={href === path ? "page" : undefined}
                  className="flex min-h-10 items-center rounded-md px-3 font-medium hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset aria-[current=page]:bg-muted forced-colors:aria-[current=page]:underline"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </ListDetailList>
        <ListDetailContent label="Person" restoreKey={path} loading={loading}>
          {person ? (
            <div className="p-5">
              <ListDetailBack
                label="Crew"
                render={<Link href="/crew" onFollow={setPath} />}
                className="-ms-2 mb-3"
              />
              {loading ? (
                <SkeletonText lines={2} className="max-w-60" />
              ) : (
                <>
                  <h3 className="font-semibold text-lg">{person.name}</h3>
                  <p className="text-muted-foreground">{person.task}</p>
                </>
              )}
            </div>
          ) : (
            <ListDetailEmpty>Choose somebody from the crew.</ListDetailEmpty>
          )}
        </ListDetailContent>
      </ListDetail>
    </div>
  );
}
