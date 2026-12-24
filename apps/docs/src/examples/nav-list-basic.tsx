import { NavList, NavListIcon, NavListItem, NavListLink } from "glowyx-ui";
import { Bell, CreditCard, KeyRound, User, Users } from "lucide-react";

const pages = [
  { name: "Profile", icon: User },
  { name: "Team", icon: Users },
  { name: "Notifications", icon: Bell },
  { name: "Billing", icon: CreditCard },
  { name: "Passwords and keys", icon: KeyRound },
];

export default function NavListBasic() {
  return (
    <NavList label="Settings" className="max-w-60">
      {pages.map(({ name, icon: Icon }) => (
        <NavListItem key={name}>
          <NavListLink href="#" current={name === "Team"}>
            <NavListIcon>
              <Icon />
            </NavListIcon>
            {name}
          </NavListLink>
        </NavListItem>
      ))}
    </NavList>
  );
}
