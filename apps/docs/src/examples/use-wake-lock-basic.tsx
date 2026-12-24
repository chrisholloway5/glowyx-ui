"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Label,
  Switch,
  useWakeLock,
} from "glowyx-ui";
import { SunIcon } from "lucide-react";
import { useState } from "react";

const steps = [
  "Mix 500 g of flour, 350 ml of water, 10 g of salt and a pinch of yeast.",
  "Cover the bowl and let the dough rest overnight.",
  "Fold it twice, shape a loaf and wait for an hour.",
  "Bake it for 45 minutes at 230 °C, the first 30 with a lid.",
];

export default function UseWakeLockBasic() {
  const [wanted, setWanted] = useState(false);
  const { active, supported, error } = useWakeLock(wanted);

  let says = active ? "It stays on." : "It may go dark.";
  if (error) says = "Your device said no. It may be saving power.";
  if (supported === false) says = "This browser can't do it.";

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Overnight bread</CardTitle>
        <CardDescription>One loaf, 20 minutes of work</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid list-decimal gap-2 ps-5 text-sm">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </CardContent>
      <CardFooter className="gap-3 border-border border-t pt-4">
        <SunIcon
          aria-hidden="true"
          className={
            active
              ? "size-5 shrink-0 fill-current text-primary drop-shadow-[0_0_6px_var(--primary)]"
              : "size-5 shrink-0 text-muted-foreground"
          }
        />
        <div className="grid flex-1 gap-1">
          <Label htmlFor="wake-lock-recipe">Keep the screen on</Label>
          <p id="wake-lock-recipe-says" role="status" className="text-muted-foreground text-sm">
            {says}
          </p>
        </div>
        <Switch
          id="wake-lock-recipe"
          aria-describedby="wake-lock-recipe-says"
          checked={wanted}
          onCheckedChange={setWanted}
          disabled={supported === false}
        />
      </CardFooter>
    </Card>
  );
}
