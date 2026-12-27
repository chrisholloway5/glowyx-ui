"use client";

import {
  AnimatedFaceScanIcon,
  AnimatedFingerprintIcon,
  AnimatedShieldCheckIcon,
  AnimatedUserIcon,
  Button,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const steps = {
  start: { text: "How would you like to sign in?", Icon: AnimatedUserIcon },
  finger: { text: "Touch the sensor", Icon: AnimatedFingerprintIcon },
  face: { text: "Look at the camera", Icon: AnimatedFaceScanIcon },
  done: { text: "You are signed in", Icon: AnimatedShieldCheckIcon },
};

export default function AnimatedPeopleSignIn() {
  const [step, setStep] = useState<keyof typeof steps>("start");
  const asking = step === "finger" || step === "face";
  const { text, Icon } = steps[step];

  // Stands for the device, which knows the person after a moment.
  useEffect(() => {
    if (step !== "finger" && step !== "face") return;
    const timer = setTimeout(() => setStep("done"), 3000);
    return () => clearTimeout(timer);
  }, [step]);

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4 rounded-xl border border-border p-6 text-center">
      {/* It goes on for as long as the device waits. */}
      <Icon
        size={56}
        weight="light"
        trigger="view"
        repeat={asking ? "infinite" : 1}
        className={step === "done" ? "text-success" : undefined}
      />
      <p role="status" className="font-medium text-sm">
        {text}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => setStep("finger")}>
          Fingerprint
        </Button>
        <Button variant="outline" onClick={() => setStep("face")}>
          Face
        </Button>
      </div>
    </div>
  );
}
