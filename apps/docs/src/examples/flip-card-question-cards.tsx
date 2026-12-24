import { CardContent, FlipCard, FlipCardBack, FlipCardFront, FlipCardTrigger } from "glowyx-ui";
import { RotateCcw } from "lucide-react";

const words = [
  { word: "a janela", meaning: "the window", sentence: "Abre a janela, por favor." },
  { word: "o comboio", meaning: "the train", sentence: "O comboio parte às nove." },
  { word: "amanhã", meaning: "tomorrow", sentence: "Até amanhã!" },
];

export default function FlipCardQuestionCards() {
  return (
    <ul className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
      {words.map(({ word, meaning, sentence }) => (
        <li key={word} className="grid">
          <FlipCard axis="x" pressAnywhere>
            <FlipCardFront>
              <CardContent className="flex flex-1 flex-col items-center justify-between gap-6 text-center">
                <p lang="pt" className="my-auto font-semibold text-2xl">
                  {word}
                </p>
                <FlipCardTrigger
                  variant="ghost"
                  size="sm"
                  className="h-auto min-h-8 max-w-full whitespace-normal py-1"
                >
                  <RotateCcw aria-hidden="true" />
                  Show the meaning
                </FlipCardTrigger>
              </CardContent>
            </FlipCardFront>
            <FlipCardBack className="bg-muted">
              <CardContent className="flex flex-1 flex-col items-center justify-between gap-6 text-center">
                <div className="my-auto">
                  <p className="font-semibold text-lg">{meaning}</p>
                  <p lang="pt" className="text-muted-foreground text-sm">
                    {sentence}
                  </p>
                </div>
                <FlipCardTrigger
                  variant="ghost"
                  size="sm"
                  className="h-auto min-h-8 max-w-full whitespace-normal py-1"
                >
                  <RotateCcw aria-hidden="true" />
                  Show the word
                </FlipCardTrigger>
              </CardContent>
            </FlipCardBack>
          </FlipCard>
        </li>
      ))}
    </ul>
  );
}
