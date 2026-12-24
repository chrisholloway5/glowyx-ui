import { Avatar, AvatarFallback, AvatarGroup, Presence } from "glowyx-ui";
import { useState } from "react";

const sizes = ["xs", "sm", "md", "lg", "xl", "2xl"] as const;

export const Sizes = () => (
  <div>
    {sizes.map((size) => (
      <Presence key={size} status="busy">
        <Avatar size={size}>
          <AvatarFallback>AR</AvatarFallback>
        </Avatar>
      </Presence>
    ))}
  </div>
);

export const Group = () => (
  <AvatarGroup>
    {["AR", "BO", "CM"].map((name) => (
      <Presence key={name} status="online">
        <Avatar style={{ background: "red" }}>
          <AvatarFallback style={{ background: "red", color: "red" }}>{name}</AvatarFallback>
        </Avatar>
      </Presence>
    ))}
  </AvatarGroup>
);

export function Arrives() {
  const [here, setHere] = useState(false);
  return (
    <div style={{ padding: 40 }}>
      <button type="button" onClick={() => setHere(!here)}>
        Change
      </button>
      <Presence status={here ? "online" : "offline"} delay={0} pulse />
    </div>
  );
}
