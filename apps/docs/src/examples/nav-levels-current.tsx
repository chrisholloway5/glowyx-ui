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

export default function NavLevelsCurrent() {
  return (
    <div className="w-full max-w-xs">
      {/* The values are addresses, so the way to this page is in the address itself. */}
      <NavLevels
        label="Handbook"
        path="/handbook/travel/booking"
        defaultValue={["/handbook/travel"]}
        height="auto"
      >
        <NavLevelsPanel>
          <NavLevelsList>
            <NavLevelsLink href="/handbook" match="exact">
              Welcome
            </NavLevelsLink>
            <NavLevelsLink href="/handbook/hours">Working hours</NavLevelsLink>
            <NavLevelsTrigger value="/handbook/travel">Travel</NavLevelsTrigger>
          </NavLevelsList>
        </NavLevelsPanel>
        <NavLevelsPanel value="/handbook/travel">
          <NavLevelsBack />
          <NavLevelsTitle>Travel</NavLevelsTitle>
          <NavLevelsList>
            <NavLevelsLink href="/handbook/travel/booking">Booking a trip</NavLevelsLink>
            <NavLevelsLink href="/handbook/travel/expenses">Claiming expenses</NavLevelsLink>
            <NavLevelsLink href="/handbook/travel/insurance">Insurance abroad</NavLevelsLink>
          </NavLevelsList>
        </NavLevelsPanel>
      </NavLevels>
    </div>
  );
}
