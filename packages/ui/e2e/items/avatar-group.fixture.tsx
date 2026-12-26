import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupMore, AvatarMark } from "glowyx-ui";
import { useState } from "react";

const names = [
  "Ana López",
  "Ben Okafor",
  "Chloé Martin",
  "Dev Patel",
  "Elif Yılmaz",
  "Finn Berg",
  "Grace Kim",
  "Hugo Silva",
  "Ines Costa",
];
const crew = names.map((name) => ({ name }));
const linked = names.map((name) => ({ name, href: `#${name.split(" ")[0]}` }));
const blue = { background: "rgb(0, 0, 255)" };

/** Three blue avatars in every size, shape, order and overlap, on a red ground. */
export function Ground() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 8, background: "red" }}>
      {(["xs", "sm", "md", "lg", "xl", "2xl"] as const).flatMap((size) =>
        (["circle", "square"] as const).flatMap((shape) =>
          (["small", "large"] as const).flatMap((overlap) =>
            (["last-on-top", "first-on-top"] as const).map((order) => {
              const look = { size, shape, overlap, order };
              const name = Object.values(look).join(", ");
              return (
                <AvatarGroup key={name} title={name} {...look}>
                  <Avatar style={blue} />
                  <AvatarMark>
                    <Avatar style={blue} />
                  </AvatarMark>
                  <Avatar style={blue} />
                </AvatarGroup>
              );
            }),
          ),
        ),
      )}
    </div>
  );
}

/** As it is without any of its props: a ring, and nothing cut out. */
export function Before() {
  return (
    <AvatarGroup>
      {["AL", "BO"].map((letters) => (
        <Avatar key={letters}>
          <AvatarFallback>{letters}</AvatarFallback>
        </Avatar>
      ))}
    </AvatarGroup>
  );
}

export function Links() {
  return (
    <div style={{ padding: 40 }}>
      <AvatarGroup label="Crew" people={linked} max={4} />
      <br />
      <AvatarGroup label="Turned round" people={linked} max={4} order="first-on-top" />
    </div>
  );
}

export function Crew() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: 40 }}>
      <AvatarGroup label="Crew" people={crew} max={5} more={<AvatarGroupMore />} />
      <button type="button">Between</button>
      <AvatarGroup label="Eight" people={crew.slice(0, 8)} max={5} more={<AvatarGroupMore />} />
    </div>
  );
}

const thousand = Array.from({ length: 1000 }, (_, at) => ({ name: `Person ${at + 1}` }));

/** Three are there from the start. The others come when somebody wants to see them. */
export function Loading() {
  const [people, setPeople] = useState(thousand.slice(0, 3));
  return (
    <AvatarGroup
      label="Going"
      people={people}
      total={1000}
      max={3}
      more={<AvatarGroupMore onOpenChange={(open) => open && setPeople(thousand)} />}
    />
  );
}
