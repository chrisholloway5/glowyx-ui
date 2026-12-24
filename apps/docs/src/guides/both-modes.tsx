import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Card,
  CardContent,
  Progress,
  Switch,
} from "glowyx-ui";
import type { CSSProperties } from "react";
import { readRepo } from "../content/repo.ts";
import { readThemeCss } from "../content/theme-css.ts";

const theme = readThemeCss(readRepo("packages/ui/src/styles/tokens.css"));

/** The theme's own values, so that each half has its mode whatever the page around it has. */
const valuesOf = (mode: "light" | "dark") =>
  ({
    ...Object.fromEntries(
      Object.entries({ ...theme.light, ...theme[mode] }).map(([name, value]) => [
        `--${name}`,
        value,
      ]),
    ),
    colorScheme: mode,
  }) as CSSProperties;

function Half({ mode, tag }: { mode: "light" | "dark"; tag: string }) {
  return (
    <div
      data-mode={mode}
      style={valuesOf(mode)}
      className="flex min-w-0 flex-1 flex-col gap-4 bg-background p-4 text-foreground sm:p-6"
    >
      <code dir="ltr" className="font-mono text-code text-muted-foreground">
        {tag}
      </code>
      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback>IS</AvatarFallback>
            </Avatar>
            <p className="min-w-0 flex-1 font-semibold">Ines Sousa</p>
            <Badge>New</Badge>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm">
            <p>Weekly report</p>
            <Switch defaultChecked />
          </div>
          <Progress value={64} />
          <div className="flex flex-wrap gap-3">
            <Button>Save</Button>
            <Button variant="outline">Cancel</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** One card in light and in dark. It is a picture: nothing in it can be reached or read out. */
export function BothModes() {
  return (
    <div
      inert
      aria-hidden="true"
      className="flex overflow-hidden rounded-lg border border-border max-sm:flex-col [.wireframe_&]:grayscale"
    >
      <Half mode="light" tag="<html>" />
      <Half mode="dark" tag='<html class="dark">' />
    </div>
  );
}
