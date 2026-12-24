"use client";

import { BreadcrumbsTrail } from "glowyx-ui";
import { FolderIcon, HouseIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";

const folders = [
  { label: "Home", href: "/", icon: <HouseIcon aria-hidden="true" /> },
  { label: "Recipes", href: "/recipes", icon: <FolderIcon aria-hidden="true" /> },
  { label: "Baking", href: "/recipes/baking", icon: <FolderIcon aria-hidden="true" /> },
  { label: "Bread", href: "/recipes/baking/bread", icon: <FolderIcon aria-hidden="true" /> },
  { label: "Rye", href: "/recipes/baking/bread/rye", icon: <FolderIcon aria-hidden="true" /> },
];

/** Stands in for your router's link, which changes the page without loading it again. */
function RouterLink({
  to,
  onGo,
  ...props
}: ComponentProps<"a"> & { to: string; onGo: () => void }) {
  return (
    <a
      {...props}
      href={to}
      onClick={(event) => {
        props.onClick?.(event);
        event.preventDefault();
        onGo();
      }}
    />
  );
}

export default function BreadcrumbsMenuFromData() {
  const [path, setPath] = useState("/recipes/baking/bread/rye");
  const trail = folders.filter(({ href }) => path.startsWith(href));
  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-3 text-sm">
      <BreadcrumbsTrail
        items={trail}
        max={4}
        phone="scroll"
        renderLink={({ href = "/" }) => <RouterLink to={href} onGo={() => setPath(href)} />}
        structuredData="https://recipes.example"
      />
      <p aria-live="polite" className="text-muted-foreground">
        You are in {path}
      </p>
    </div>
  );
}
