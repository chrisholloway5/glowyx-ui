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

/** A drawn stage plan. Yours is the MediaStream of the shared screen. */
const stagePlan = (
  <svg viewBox="0 0 640 360" aria-hidden="true">
    <path fill="#f7f5ef" d="M0 0h640v360H0z" />
    <g fill="none" stroke="#33415c" strokeWidth="3">
      <path d="M90 70h460l-50 200H140z" />
      <path strokeDasharray="8 7" d="M140 270q180 60 360 0M320 70v200" />
      <path d="M210 120h70v44h-70zM372 130a30 30 0 1 0 60 0 30 30 0 1 0-60 0" />
    </g>
    <path fill="#d46a6a" d="M300 206h40v28h-40z" />
    <g fill="#33415c" fontFamily="system-ui, sans-serif" fontSize="17" direction="ltr">
      <text x="24" y="38" fontSize="22" fontWeight="600">
        Act two, the harbour
      </text>
      <text x="222" y="186">
        Boat
      </text>
      <text x="380" y="186">
        Crane
      </text>
      <text x="296" y="256">
        Bench
      </text>
    </g>
  </svg>
);

export default function CallGridScreen() {
  const [sharing, setSharing] = useState(true);
  const people: CallPerson[] = [
    {
      id: "mira",
      name: "Mira Halvorsen",
      self: true,
      muted: true,
      stream: camera("#3d5a6c", "#e0a458", "#2b1d16", "#d9a07b"),
    },
    {
      id: "tomas",
      name: "Tomás Rivera",
      speaking: true,
      stream: camera("#5b4b6e", "#4f9d8b", "#17120f", "#b97a56"),
      screen: sharing ? stagePlan : null,
    },
    { id: "amara", name: "Amara Diallo", cameraOff: true },
  ];

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-4">
      <CallGrid people={people} />
      <Button variant="outline" onClick={() => setSharing(!sharing)}>
        {sharing ? "Stop Tomás’s screen" : "Let Tomás share his screen"}
      </Button>
    </div>
  );
}
