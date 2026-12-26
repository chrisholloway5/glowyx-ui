"use client";

import {
  AnimatedUserCheckIcon,
  AnimatedUserPlusIcon,
  AnimatedUserXIcon,
  Avatar,
  AvatarFallback,
  Button,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { useState } from "react";

const people = [
  { name: "Mina Sato", initials: "MS" },
  { name: "Tom Okoro", initials: "TO" },
  { name: "Lea Brandt", initials: "LB" },
];

const words = { approve: "Is in the team now", decline: "Was turned down" };
type Answer = keyof typeof words;

export default function AnimatedPeopleTeam() {
  const [answers, setAnswers] = useState<Record<string, Answer | undefined>>({});
  return (
    <div className="grid w-full max-w-sm gap-4">
      <ul className="divide-y divide-border rounded-lg border border-border">
        {people.map(({ name, initials }) => {
          const answer = answers[name];
          return (
            <li key={name} className="flex items-center gap-3 p-3">
              <Avatar size="sm" aria-hidden="true">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{name}</p>
                <p className="text-muted-foreground">
                  {answer ? words[answer] : "Would like to join"}
                </p>
              </div>
              <ToggleGroup<Answer>
                aria-label={`Answer to ${name}`}
                size="icon"
                value={answer ? [answer] : []}
                onValueChange={([next]) => setAnswers({ ...answers, [name]: next })}
              >
                <Toggle value="approve" aria-label="Approve">
                  <AnimatedUserCheckIcon />
                </Toggle>
                <Toggle value="decline" aria-label="Turn down">
                  <AnimatedUserXIcon />
                </Toggle>
              </ToggleGroup>
            </li>
          );
        })}
      </ul>
      <Button variant="outline" className="justify-self-start">
        <AnimatedUserPlusIcon />
        Invite somebody
      </Button>
    </div>
  );
}
