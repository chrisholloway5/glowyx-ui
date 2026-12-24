import {
  NavLevels,
  NavLevelsBack,
  NavLevelsLink,
  NavLevelsList,
  NavLevelsPanel,
  NavLevelsTitle,
  NavLevelsTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type navLevels from "../content/items/nav-levels.ts";

export default function NavLevelsVariant({
  variant,
  size,
  level,
}: CombinationOf<typeof navLevels>) {
  return (
    <div className="w-44 max-w-full">
      <NavLevels
        label="Shop"
        path="/sale"
        height="auto"
        variant={variant}
        size={size}
        defaultValue={level === "below" ? ["lamps"] : []}
      >
        <NavLevelsPanel>
          <NavLevelsList>
            <NavLevelsTrigger value="lamps">Lamps</NavLevelsTrigger>
            <NavLevelsLink href="/sale">Sale</NavLevelsLink>
          </NavLevelsList>
        </NavLevelsPanel>
        <NavLevelsPanel value="lamps">
          <NavLevelsBack />
          <NavLevelsTitle>Lamps</NavLevelsTitle>
          <NavLevelsList>
            <NavLevelsLink href="/lamps/table">Table lamps</NavLevelsLink>
          </NavLevelsList>
        </NavLevelsPanel>
      </NavLevels>
    </div>
  );
}
