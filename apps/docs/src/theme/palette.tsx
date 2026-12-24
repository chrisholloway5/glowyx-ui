import { cn } from "cn";
import type { ThemeValues } from "../content/theme-css.ts";
import { swatchClass } from "../site/chosen";
import { exactHex } from "./color.ts";
import { inMode } from "./pairs.ts";

const rows = [
  ["primary", "Buttons, links"],
  ["ring", "Focus ring"],
  ["accent", "Accent"],
  ["glow-1", "First glow"],
  ["glow-2", "Second glow"],
  ["glow-3", "Third glow"],
  ["chart-2", "Second series"],
  ["chart-3", "Third series"],
  ["chart-4", "Fourth series"],
  ["chart-5", "Fifth series"],
  ["muted", "Quiet surface"],
  ["border", "Border"],
] as const;

/** What the colour became, light and dark side by side, each on its own mode's ground. */
export function Palette({ values, brand }: { values: ThemeValues; brand: string }) {
  const modes = (["light", "dark"] as const).map((mode) => ({
    mode,
    colors: inMode(values, mode),
  }));
  return (
    <section
      aria-labelledby="colours"
      className="flex min-w-0 max-w-3xl flex-[1_1_min(100%,22rem)] flex-col gap-4"
    >
      <h2 id="colours" className="font-bold text-2xl tracking-tight">
        What came of your colour
      </h2>
      <table className="w-full max-w-3xl table-fixed border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="text-start text-muted-foreground">
            <th scope="col" className="pb-2 text-start font-medium">
              Used for
            </th>
            {modes.map(({ mode }) => (
              <th
                key={mode}
                scope="col"
                className="w-[37%] ps-2 pb-2 text-start sm:ps-3 font-medium"
              >
                {mode === "light" ? "Light" : "Dark"}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, words], index) => (
            <tr key={name}>
              <th
                scope="row"
                className={cn(
                  "wrap-anywhere py-1.5 pe-2 text-start font-normal",
                  index === 0 && "pt-3",
                  index === rows.length - 1 && "pb-3",
                )}
              >
                {words}
              </th>
              {modes.map(({ mode, colors }) => {
                const hex = exactHex(colors[name]);
                return (
                  <td
                    key={mode}
                    style={{
                      backgroundColor: colors.background,
                      color: hex === brand ? colors.foreground : colors["muted-foreground"],
                      borderColor: colors.border,
                    }}
                    className={cn(
                      "border-x px-2 py-1.5 sm:px-3",
                      mode === "dark" && "border-s-0",
                      index === 0 && "border-t pt-3",
                      index === rows.length - 1 && "border-b pb-3",
                      index === 0 && (mode === "light" ? "rounded-ss-xl" : "rounded-se-xl"),
                      index === rows.length - 1 &&
                        (mode === "light" ? "rounded-es-xl" : "rounded-ee-xl"),
                    )}
                  >
                    <span className="flex flex-wrap items-center gap-x-2">
                      <span
                        aria-hidden="true"
                        className={cn(swatchClass, "size-5 shrink-0 rounded-full")}
                        style={{ backgroundColor: colors[name] }}
                      />
                      <span className="wrap-anywhere min-w-0 font-mono text-code" dir="ltr">
                        {hex}
                      </span>
                      {hex === brand && <span className="font-semibold text-xs">yours</span>}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
