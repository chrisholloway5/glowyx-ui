"use client";

import { IconButton, VideoThumbnail } from "glowyx-ui";
import { BookmarkIcon } from "lucide-react";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/soup.jpg". */
const soup = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><path fill="#f3dfc8" d="M0 0h640v360H0z"/><circle cx="320" cy="190" r="140" fill="#f9f5ee"/><circle cx="320" cy="190" r="112" fill="#d9772f"/><path fill="none" stroke="#f6e2c4" stroke-width="10" stroke-linecap="round" d="M260 180c30-40 70-30 70 0s40 40 60 0"/><g fill="#5f8a4c"><circle cx="280" cy="230" r="8"/><circle cx="350" cy="240" r="8"/><circle cx="370" cy="150" r="8"/></g></svg>',
)}`;

export default function VideoThumbnailWithActions() {
  const [isSaved, setIsSaved] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <VideoThumbnail
        src={soup}
        title="Pumpkin soup in half an hour"
        href="#soup"
        duration={655}
        actions={
          <IconButton
            label="Watch later"
            size="sm"
            variant="secondary"
            aria-pressed={isSaved}
            onClick={() => setIsSaved(!isSaved)}
          >
            <BookmarkIcon className={isSaved ? "fill-current" : undefined} />
          </IconButton>
        }
      />
      <p className="font-medium text-sm">Pumpkin soup in half an hour</p>
    </div>
  );
}
