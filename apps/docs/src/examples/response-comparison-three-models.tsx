"use client";

import {
  Message,
  MessageContent,
  ModelMark,
  ResponseComparison,
  ResponseComparisonItem,
} from "glowyx-ui";

const answers = [
  {
    model: "Nova 3",
    status: "done",
    time: "3.1 s",
    tokens: "184 tokens",
    text: "Pack for the coldest evening and not for the warmest noon.\n\n1. Two layers of wool, one thin and one thick.\n2. A shell that keeps out the rain and the wind.\n3. Boots you have already walked in for a week.\n4. A hat, gloves and a scarf in one bag, on top.\n5. A second pair of trousers that dries overnight.\n\nLeave the umbrella at home: the wind in the Hebrides turns it inside out on the first day.",
  },
  {
    model: "Atlas Mini",
    status: "done",
    time: "0.8 s",
    tokens: "52 tokens",
    text: "A rain jacket, a warm jumper, walking boots and a hat. It rains on two days out of three in October, so take two pairs of socks for each day.",
  },
  {
    model: "Juniper Large",
    status: "error",
    time: "30 s",
    tokens: "0 tokens",
    text: "The model didn't answer in time.",
  },
] as const;

export default function ResponseComparisonThreeModels() {
  return (
    <ResponseComparison size="sm" layout="columns" syncScroll className="sm:max-h-96">
      {answers.map(({ model, status, time, tokens, text }) => (
        <ResponseComparisonItem
          key={model}
          value={model}
          label={model}
          mark={<ModelMark name={model} tone="auto" size="sm" />}
          status={status}
          meta={
            <>
              <span>{time}</span>
              <span>{tokens}</span>
            </>
          }
        >
          <Message from="assistant" author={model} size="sm" headingLevel={4}>
            <MessageContent>{text}</MessageContent>
          </Message>
        </ResponseComparisonItem>
      ))}
    </ResponseComparison>
  );
}
