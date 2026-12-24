import {
  Badge,
  ReviewCard,
  ReviewCardBody,
  ReviewCardFacts,
  ReviewCardHeader,
  ReviewCardVote,
} from "glowyx-ui";

export default function ReviewCardWithFacts() {
  return (
    <ReviewCard
      className="max-w-lg"
      variant="card"
      rating={3.5}
      title="Runs small"
      author="Aylin Demir"
      date="2026-09-27"
      verified
    >
      <ReviewCardHeader />
      <ReviewCardFacts
        facts={[
          { label: "Size bought", value: "M" },
          { label: "Height", value: "172 cm" },
          { label: "Fit", value: <Badge variant="secondary">A size too small</Badge> },
        ]}
      />
      <ReviewCardBody>
        The cloth is lovely, but I could hardly close it over a jumper. Take one size more than you
        usually do.
      </ReviewCardBody>
      <ReviewCardVote helpful={31} voted />
    </ReviewCard>
  );
}
