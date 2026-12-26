/**
 * The ways of answering that people choose from. Give each the name of your provider's model in lib/assistant.ts,
 * so that you can change that without anybody noticing.
 */
export const ways = [
  { id: "quick", name: "Quick", description: "Answers at once. Right for most questions" },
  {
    id: "thorough",
    name: "Thorough",
    description: "Thinks first, and shows what it thought. Takes longer",
  },
] as const;

export type WayId = (typeof ways)[number]["id"];

export const isWay = (id: unknown): id is WayId => ways.some((way) => way.id === id);
