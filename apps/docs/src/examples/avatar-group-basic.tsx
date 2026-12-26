import { AvatarGroup, AvatarGroupMore } from "glowyx-ui";

const crew = [
  { name: "Ana López" },
  { name: "Ben Okafor" },
  { name: "Chloé Martin" },
  { name: "Dev Patel" },
  { name: "Elif Yılmaz" },
  { name: "Finn Berg" },
  { name: "Grace Kim" },
  { name: "Hugo Silva" },
  { name: "Ines Costa" },
];

export default function AvatarGroupBasic() {
  return <AvatarGroup label="Crew" people={crew} max={5} more={<AvatarGroupMore />} />;
}
