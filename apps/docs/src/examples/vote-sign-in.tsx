import { Vote } from "glowyx-ui";

export default function VoteSignIn() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Vote
        label="Vote for: shared calendar"
        layout="row"
        defaultCount={1284}
        reason={
          <>
            To vote,{" "}
            <a href="#sign-in" className="font-medium text-primary underline underline-offset-4">
              sign in
            </a>
            .
          </>
        }
      />
      <Vote
        label="Vote for: bills as PDF"
        layout="row"
        readOnly
        defaultValue={1}
        defaultCount={312}
      />
    </div>
  );
}
