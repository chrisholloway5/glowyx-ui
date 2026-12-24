"use client";

import {
  Button,
  NavLevels,
  NavLevelsBack,
  NavLevelsLink,
  NavLevelsList,
  NavLevelsPanel,
  NavLevelsTitle,
  NavLevelsTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "glowyx-ui";

const topics = [
  "Getting started",
  "Invoices",
  "Payments",
  "Refunds",
  "Taxes",
  "Team and roles",
  "Import and export",
];

export default function NavLevelsPopover() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline">Help</Button>} />
      <PopoverContent align="start" className="w-64 p-2">
        <NavLevels label="Help" height="auto">
          <NavLevelsPanel>
            <NavLevelsList>
              <NavLevelsTrigger value="guides">Guides</NavLevelsTrigger>
              <NavLevelsLink href="#status">System status</NavLevelsLink>
              <NavLevelsLink href="#contact">Contact us</NavLevelsLink>
            </NavLevelsList>
          </NavLevelsPanel>
          <NavLevelsPanel value="guides">
            <NavLevelsBack />
            <NavLevelsTitle>Guides</NavLevelsTitle>
            <NavLevelsList>
              {topics.map((topic) => (
                <NavLevelsLink key={topic} href={`#${topic.toLowerCase().replaceAll(" ", "-")}`}>
                  {topic}
                </NavLevelsLink>
              ))}
            </NavLevelsList>
          </NavLevelsPanel>
        </NavLevels>
      </PopoverContent>
    </Popover>
  );
}
