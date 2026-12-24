import {
  Button,
  LockedContent,
  LockedContentActions,
  LockedContentDescription,
  LockedContentMessage,
  LockedContentTitle,
} from "glowyx-ui";

export default function LockedContentArticle() {
  return (
    <article className="flex w-full max-w-lg flex-col gap-3">
      <h2 className="font-semibold text-xl">How a hedge becomes a home</h2>
      <LockedContent
        reason="sign-in"
        previewHeight="11rem"
        message={
          <LockedContentMessage>
            <LockedContentTitle>Read on with an account</LockedContentTitle>
            <LockedContentDescription>
              It takes a minute, costs nothing, and opens every article.
            </LockedContentDescription>
            <LockedContentActions>
              <Button>Create an account</Button>
              <Button variant="ghost">Sign in</Button>
            </LockedContentActions>
          </LockedContentMessage>
        }
      >
        {/* Only the first lines. The rest stays on the server until somebody signs in. */}
        <div className="flex flex-col gap-3 text-sm leading-6">
          <p>
            In its first year a hedge is a row of sticks. Nobody nests there, and the wind goes
            straight through. It takes three winters of cutting before the branches cross, and with
            the first thorns come the wrens.
          </p>
          <p>
            What happens next depends on what you leave alone. A strip of long grass at its foot
            keeps the ground cool, and in the cool the beetles stay. Where there are beetles, sooner
            or later there is a hedgehog.
          </p>
          <p>The rest of the year is mostly waiting, and a pair of sharp shears.</p>
        </div>
      </LockedContent>
    </article>
  );
}
