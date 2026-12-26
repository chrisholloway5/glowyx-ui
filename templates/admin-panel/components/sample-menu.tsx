"use client";

import {
  Button,
  confirm,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  toast,
} from "glowyx-ui";
import { ChevronDown, FlaskConical } from "lucide-react";
import { type Pretending, people, pretend } from "@/lib/pretend";
import { resetSample } from "@/lib/server";
import { forget } from "@/lib/use-answer";
import { usePretending } from "@/lib/use-me";
import { endWalks } from "@/lib/walk";

const answers: Record<Pretending["answers"], string> = {
  all: "Answers",
  fails: "Fails",
  nothing: "Has nothing yet",
};
const roles: Record<Pretending["role"], string> = {
  owner: "May do everything",
  packing: "Orders and stock only",
  reader: "May only look",
};

/**
 * Says on every page that nothing here is real, and shows the panel in each of its states: slow, failing,
 * empty, and as somebody who may do less. Take it out of the sidebar once lib/server.ts asks your server.
 */
export function SampleMenu({ plain = false }: { plain?: boolean }) {
  const now = usePretending();
  const change = (next: Partial<Pretending>) => {
    pretend(next);
    endWalks();
    forget();
  };
  const isUsual = !now.slow && now.answers === "all" && now.role === "owner";
  const said = [
    now.slow && "slow",
    now.answers !== "all" && answers[now.answers].toLowerCase(),
    now.role !== "owner" && people[now.role].name.split(" ")[0],
  ].filter(Boolean);

  async function anew() {
    const yes = await confirm({
      title: "Put the sample back?",
      description: "Everything that was changed in this tab goes. This can't be undone.",
      action: "Put it back",
      variant: "destructive",
    });
    if (!yes) return;
    resetSample();
    endWalks();
    forget();
    toast.success("The sample is as it was");
  }

  return (
    <Menu>
      {plain ? (
        <MenuTrigger render={<Button variant="outline" size="sm" />}>
          {isUsual ? "As usual" : said.join(", ")}
          <ChevronDown />
        </MenuTrigger>
      ) : (
        <MenuTrigger
          aria-label="Sample: what the pretend server does"
          className="flex w-full items-start gap-2 rounded-sm px-2 py-1.5 text-start text-muted-foreground text-xs hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring group-data-folded/sidebar:justify-center group-data-folded/sidebar:px-0"
        >
          <FlaskConical aria-hidden="true" className="mt-px size-4 shrink-0" />
          <span className="group-data-folded/sidebar:hidden">
            <b className="block font-medium text-foreground">
              {isUsual ? "Sample data" : `Sample: ${said.join(", ")}`}
            </b>
            Changes stay in this tab
          </span>
        </MenuTrigger>
      )}
      <MenuContent side="top" align="start">
        <MenuGroup>
          <MenuGroupLabel>The pretend server</MenuGroupLabel>
          <MenuRadioGroup
            value={now.answers}
            onValueChange={(value) => change({ answers: value as Pretending["answers"] })}
          >
            {Object.entries(answers).map(([value, label]) => (
              <MenuRadioItem key={value} value={value}>
                {label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
          <MenuCheckboxItem checked={now.slow} onCheckedChange={(slow) => change({ slow })}>
            Is slow
          </MenuCheckboxItem>
        </MenuGroup>
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel>Signed in as</MenuGroupLabel>
          <MenuRadioGroup
            value={now.role}
            onValueChange={(value) => change({ role: value as Pretending["role"] })}
          >
            {Object.entries(roles).map(([value, label]) => (
              <MenuRadioItem key={value} value={value}>
                <span>
                  {people[value as Pretending["role"]].name}
                  <span className="block text-muted-foreground text-xs">{label}</span>
                </span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem onClick={() => void anew()}>Put the sample back</MenuItem>
      </MenuContent>
    </Menu>
  );
}
