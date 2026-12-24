"use client";

import {
  Avatar,
  AvatarFallback,
  Button,
  HoverCard,
  HoverCardActions,
  HoverCardContent,
  HoverCardHeader,
  HoverCardMedia,
  HoverCardTrigger,
} from "glowyx-ui";
import { useState } from "react";

export default function HoverCardCover() {
  const [following, setFollowing] = useState(false);
  return (
    <p className="text-sm">
      Photographs by{" "}
      <HoverCard>
        <HoverCardTrigger>Kwame Osei</HoverCardTrigger>
        <HoverCardContent side="top">
          <HoverCardMedia className="bg-linear-to-tr from-primary to-chart-4" />
          <HoverCardHeader
            avatar={
              <Avatar size="lg">
                <AvatarFallback>KO</AvatarFallback>
              </Avatar>
            }
            name="Kwame Osei"
            description="Harbours, boats and the people on them"
          />
          <HoverCardActions>
            <Button
              size="sm"
              variant={following ? "outline" : "default"}
              onClick={() => setFollowing(!following)}
            >
              {following ? "Unfollow" : "Follow"}
            </Button>
            <Button size="sm" variant="ghost" nativeButton={false} render={<a href="#kwame" />}>
              All photographs
            </Button>
          </HoverCardActions>
        </HoverCardContent>
      </HoverCard>
    </p>
  );
}
