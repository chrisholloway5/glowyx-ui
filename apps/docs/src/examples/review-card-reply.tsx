import {
  ReviewCard,
  ReviewCardBody,
  ReviewCardHeader,
  ReviewCardReply,
  ReviewCardVote,
} from "glowyx-ui";

export default function ReviewCardWithReply() {
  return (
    <ReviewCard
      className="max-w-lg"
      rating={2}
      title="Schöne Lampe, lautes Netzteil"
      author="Ruth Adler"
      date="2026-11-20"
      lang="de"
      verified
    >
      <ReviewCardHeader />
      <ReviewCardBody translation="The lamp looks good and gives a warm light. But the power supply hums, and in a quiet bedroom you hear it. I would like to exchange it.">
        Die Lampe sieht gut aus und macht warmes Licht. Aber das Netzteil brummt, und im stillen
        Schlafzimmer hört man das. Ich würde es gern umtauschen.
      </ReviewCardBody>
      <ReviewCardVote helpful={4} />
      <ReviewCardReply author="Lampenhaus Nord" date="2026-11-21">
        We are sorry about the hum: a few supplies from September have it. A new one is on its way
        to you, and you can keep the old one.
      </ReviewCardReply>
    </ReviewCard>
  );
}
