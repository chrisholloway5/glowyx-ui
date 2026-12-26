"use client";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
} from "glowyx-ui";
import { type ComponentProps, useState } from "react";

const guides = [
  { href: "/guides/sourdough", title: "Sourdough" },
  { href: "/guides/rye", title: "Rye bread" },
  { href: "/guides/rolls", title: "Rolls in an hour" },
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

export default function NavigationMenuCurrent() {
  const [path, setPath] = useState("/guides/rye");
  const link = <Link onFollow={setPath} />;
  return (
    <div className="flex flex-col items-start gap-4">
      <NavigationMenu label="Main" path={path} align="center">
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuLink href="/recipes" render={link}>
              Recipes
            </NavigationMenuLink>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Guides</NavigationMenuTrigger>
            <NavigationMenuContent>
              {guides.map((guide) => (
                <NavigationMenuPanelLink key={guide.href} {...guide} render={link} />
              ))}
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="/flour" render={link}>
              Flour
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      <p className="ps-3 text-muted-foreground text-sm">You are on {path}</p>
    </div>
  );
}
