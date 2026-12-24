import { Avatar, AvatarFallback, AvatarGroup, AvatarMark, AvatarName } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const dot = <span style={{ background: "rgb(0, 128, 0)" }} />;
const sizes = ["xs", "sm", "md", "lg", "xl", "2xl"] as const;
const shapes = ["circle", "square"] as const;

/** A column that stretches what stands in it, on a red ground, with a blue avatar in each size. */
export function Marks() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, background: "red" }}>
      {shapes.flatMap((shape) =>
        sizes.flatMap((size) =>
          [dot, 12].map((mark) => (
            <AvatarMark
              key={`${shape} ${size} ${typeof mark}`}
              data-testid="mark"
              mark={mark}
              label="Online"
              position={size === "lg" ? "top-end" : "bottom-end"}
            >
              <Avatar size={size} shape={shape} style={{ background: "blue" }} />
            </AvatarMark>
          )),
        ),
      )}
    </div>
  );
}

export function Group() {
  return (
    <AvatarGroup data-testid="group">
      {["AL", "MK", "JD"].map((initials) => (
        <AvatarMark key={initials} mark={dot} label="Online">
          <Avatar>
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </AvatarMark>
      ))}
    </AvatarGroup>
  );
}

export function Names() {
  return (
    <div style={{ width: 200 }}>
      <AvatarName
        href="#wilhelmina"
        name="Wilhelmina Featherstonehaugh-Montgomery"
        detail="wilhelmina.featherstonehaugh@example.com"
        mark={120}
        markLabel={(count) => `${count} unread`}
      />
      <AvatarMark mark={dot} label="Online">
        <Avatar render={<a href="#ada">Ada</a>} />
      </AvatarMark>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Marks />
      <Group />
      <Names />
    </main>,
  );
}
