"use client";

import {
  NavLevels,
  NavLevelsBack,
  NavLevelsLink,
  NavLevelsList,
  NavLevelsPanel,
  NavLevelsTitle,
  NavLevelsTrigger,
} from "glowyx-ui";

export default function NavLevelsBasic() {
  return (
    <div className="h-80 w-full max-w-xs rounded-md border border-border p-2">
      <NavLevels label="Shop" variant="divided">
        <NavLevelsPanel>
          <NavLevelsList>
            <NavLevelsLink href="#new">New this week</NavLevelsLink>
            <NavLevelsTrigger value="lighting">Lighting</NavLevelsTrigger>
            <NavLevelsTrigger value="kitchen">Kitchen</NavLevelsTrigger>
            <NavLevelsLink href="#garden">Garden</NavLevelsLink>
            <NavLevelsLink href="#gifts">Gifts</NavLevelsLink>
            <NavLevelsLink href="#sale">Sale</NavLevelsLink>
          </NavLevelsList>
        </NavLevelsPanel>

        <NavLevelsPanel value="lighting">
          <NavLevelsBack />
          <NavLevelsTitle href="#lighting">Lighting</NavLevelsTitle>
          <NavLevelsList>
            <NavLevelsTrigger value="lamps">Lamps</NavLevelsTrigger>
            <NavLevelsLink href="#bulbs">Bulbs</NavLevelsLink>
            <NavLevelsLink href="#outdoor">Outdoor lights</NavLevelsLink>
            <NavLevelsLink href="#candles">Candles</NavLevelsLink>
          </NavLevelsList>
        </NavLevelsPanel>

        <NavLevelsPanel value="lamps">
          <NavLevelsBack />
          <NavLevelsTitle href="#lamps">Lamps</NavLevelsTitle>
          <NavLevelsList>
            <NavLevelsLink href="#table-lamps">Table lamps</NavLevelsLink>
            <NavLevelsLink href="#floor-lamps">Floor lamps</NavLevelsLink>
            <NavLevelsLink href="#wall-lamps">Wall lamps</NavLevelsLink>
          </NavLevelsList>
        </NavLevelsPanel>

        <NavLevelsPanel value="kitchen">
          <NavLevelsBack />
          <NavLevelsTitle href="#kitchen">Kitchen</NavLevelsTitle>
          <NavLevelsList>
            <NavLevelsLink href="#pans">Pots and pans</NavLevelsLink>
            <NavLevelsLink href="#knives">Knives and boards</NavLevelsLink>
            <NavLevelsLink href="#storage">Storage</NavLevelsLink>
          </NavLevelsList>
        </NavLevelsPanel>
      </NavLevels>
    </div>
  );
}
