"use client";

import { Avatar, AvatarFallback, Button, toast } from "glowyx-ui";
import { StarIcon } from "lucide-react";

export default function ToastExtrasPicture() {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <Button
        variant="outline"
        onClick={() =>
          toast("Mina Okafor", {
            description: "Are we still meeting at three?",
            icon: (
              <Avatar>
                <AvatarFallback>MO</AvatarFallback>
              </Avatar>
            ),
          })
        }
      >
        A message
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.success("Added to your favourites", { icon: <StarIcon /> })}
      >
        An icon of your own
      </Button>
    </div>
  );
}
