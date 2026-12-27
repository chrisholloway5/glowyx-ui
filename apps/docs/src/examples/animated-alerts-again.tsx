"use client";

import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertTitle,
  AnimatedWarningIcon,
  Button,
} from "glowyx-ui";
import { useEffect, useState } from "react";

export default function AnimatedAlertsAgain() {
  const [tries, setTries] = useState(1);
  const [asking, setAsking] = useState(false);

  // Stands in for your request, which has no luck here.
  useEffect(() => {
    if (!asking) return;
    const timer = setTimeout(() => {
      setTries((so) => so + 1);
      setAsking(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [asking]);

  return (
    <Alert
      variant="warning"
      className="w-full max-w-md"
      // The title stays the same, so the sign shakes to say that this is the answer to the new try.
      icon={<AnimatedWarningIcon trigger="none" playKey={tries} />}
    >
      <AlertTitle>The printer doesn't answer</AlertTitle>
      <AlertDescription>
        Is it switched on? {tries > 1 && `We have asked ${tries} times.`}
      </AlertDescription>
      <AlertActions>
        <Button variant="outline" size="sm" loading={asking} onClick={() => setAsking(true)}>
          Ask again
        </Button>
      </AlertActions>
    </Alert>
  );
}
