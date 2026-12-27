import {
  AnimatedFaceScanIcon,
  AnimatedFingerprintIcon,
  AnimatedHandWaveIcon,
  AnimatedKeyIcon,
  AnimatedShieldAlertIcon,
  AnimatedShieldCheckIcon,
  AnimatedSmileIcon,
  AnimatedUserCheckIcon,
  AnimatedUserIcon,
  AnimatedUserPlusIcon,
  AnimatedUsersIcon,
  AnimatedUserXIcon,
} from "glowyx-ui";

const icons = [
  { name: "Profile", Icon: AnimatedUserIcon },
  { name: "Invite", Icon: AnimatedUserPlusIcon },
  { name: "Approve", Icon: AnimatedUserCheckIcon },
  { name: "Remove", Icon: AnimatedUserXIcon },
  { name: "Team", Icon: AnimatedUsersIcon },
  { name: "Mood", Icon: AnimatedSmileIcon },
  { name: "Hello", Icon: AnimatedHandWaveIcon },
  { name: "Protected", Icon: AnimatedShieldCheckIcon },
  { name: "At risk", Icon: AnimatedShieldAlertIcon },
  { name: "Password", Icon: AnimatedKeyIcon },
  { name: "Fingerprint", Icon: AnimatedFingerprintIcon },
  { name: "Face scan", Icon: AnimatedFaceScanIcon },
];

export default function AnimatedPeopleBasic() {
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
