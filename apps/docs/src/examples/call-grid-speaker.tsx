"use client";

import { Button, CallGrid, type CallPerson } from "glowyx-ui";
import { useState } from "react";

/** A drawn person, so that nothing has to be asked for. Yours is a MediaStream: stream={member.stream}. */
const camera = (wall: string, shirt: string, hair: string, skin: string) => (
  <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path fill={wall} d="M0 0h320v180H0z" />
    <path
      fill="#fff"
      opacity=".14"
      d="M22 18h70v60H22zM236 92h84v6h-84zM250 62h10v30h-10zM264 70h8v22h-8z"
    />
    <path fill={shirt} d="M88 180c2-40 28-56 72-56s70 16 72 56z" />
    <path fill={skin} d="M146 104h28v24a14 12 0 0 1-28 0z" />
    <ellipse cx="160" cy="80" rx="29" ry="35" fill={skin} />
    <path
      fill={hair}
      d="M129 84c-6-30 8-50 32-50s37 20 30 50c-4-18-14-26-32-28-16 2-26 10-30 28z"
    />
  </svg>
);

const members: CallPerson[] = [
  {
    id: "mira",
    name: "Mira Halvorsen",
    self: true,
    stream: camera("#3d5a6c", "#e0a458", "#2b1d16", "#d9a07b"),
  },
  {
    id: "tomas",
    name: "Tomás Rivera",
    stream: camera("#5b4b6e", "#4f9d8b", "#17120f", "#b97a56"),
  },
  {
    id: "yuki",
    name: "Yuki Tanabe",
    stream: camera("#4a6350", "#d46a6a", "#1c1a1f", "#edc3a2"),
  },
  { id: "amara", name: "Amara Diallo", cameraOff: true },
  {
    id: "jonas",
    name: "Jonas Weber",
    stream: camera("#6b5344", "#5f7fbf", "#a4703c", "#f0c9a8"),
  },
];

export default function CallGridSpeaker() {
  const [turn, setTurn] = useState(0);
  // Oneself is never the large one while others are there.
  const talking = members[1 + (turn % 4)]?.id;
  const people = members.map((member) => ({ ...member, speaking: member.id === talking }));

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-4">
      <CallGrid layout="speaker" people={people} />
      <Button variant="outline" onClick={() => setTurn(turn + 1)}>
        Let the next one speak
      </Button>
    </div>
  );
}
