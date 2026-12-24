import { PressRipple } from "glowyx-ui";
import { Bell, ChevronRight, Languages, Moon, Shield } from "lucide-react";

const rows = [
  { name: "Notifications", value: "On", icon: Bell },
  { name: "Appearance", value: "Dark", icon: Moon },
  { name: "Language", value: "English", icon: Languages },
  { name: "Privacy", value: "", icon: Shield },
];

export default function PressRippleListRow() {
  return (
    <ul className="w-full max-w-xs divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {rows.map(({ name, value, icon: Icon }) => (
        <li key={name}>
          <a
            href={`#${name.toLowerCase()}`}
            className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
          >
            <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">{name}</span>
            <span className="text-muted-foreground">{value}</span>
            <ChevronRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
            />
            <PressRipple intensity={0.12} />
          </a>
        </li>
      ))}
    </ul>
  );
}
