import {
  AnimatedCalendarIcon,
  AnimatedCompassIcon,
  AnimatedDashboardIcon,
  AnimatedFlagIcon,
  AnimatedGlobeIcon,
  AnimatedHomeIcon,
  AnimatedLayersIcon,
  AnimatedLogInIcon,
  AnimatedLogOutIcon,
  AnimatedMapPinIcon,
  AnimatedNewspaperIcon,
  AnimatedRouteIcon,
} from "glowyx-ui";

const icons = [
  { name: "Home", Icon: AnimatedHomeIcon },
  { name: "Dashboard", Icon: AnimatedDashboardIcon },
  { name: "Explore", Icon: AnimatedCompassIcon },
  { name: "Places", Icon: AnimatedMapPinIcon },
  { name: "Language", Icon: AnimatedGlobeIcon },
  { name: "Route", Icon: AnimatedRouteIcon },
  { name: "Layers", Icon: AnimatedLayersIcon },
  { name: "Calendar", Icon: AnimatedCalendarIcon },
  { name: "Goals", Icon: AnimatedFlagIcon },
  { name: "News", Icon: AnimatedNewspaperIcon },
  { name: "Log in", Icon: AnimatedLogInIcon },
  { name: "Log out", Icon: AnimatedLogOutIcon },
];

export default function AnimatedNavigationBasic() {
  return (
    <ul className="grid w-full max-w-lg grid-cols-2 gap-2 text-sm sm:grid-cols-4">
      {icons.map(({ name, Icon }) => (
        // The whole tile plays its icon.
        <li
          key={name}
          data-icon-trigger
          className="flex min-w-0 flex-col items-center gap-3 rounded-lg px-2 py-4 text-center hover:bg-muted"
        >
          <Icon size={32} />
          {name}
        </li>
      ))}
    </ul>
  );
}
