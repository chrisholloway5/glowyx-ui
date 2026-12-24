import { ReviewCard, ReviewCardBody, ReviewCardHeader, ReviewCardVote } from "glowyx-ui";

export default function ReviewCardBasic() {
  return (
    <ReviewCard
      className="max-w-lg"
      rating={4}
      title="Warm without the weight"
      author="Mara K."
      date="2026-11-03"
      verified
    >
      <ReviewCardHeader />
      <ReviewCardBody>
        {`I wear it on the bike from October on, and it has kept the wind out so far. After three washes the colour is the same.

One star less for the pockets: a phone falls out as soon as you sit down.`}
      </ReviewCardBody>
      <ReviewCardVote helpful={12} />
    </ReviewCard>
  );
}
