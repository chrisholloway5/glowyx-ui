/*
 * What the roles of a place may do. The pages hide and close by it, so that nobody presses what would be
 * refused. It protects nothing by itself: your server has to ask the same again, with each request.
 */

/** `manage`: people and invitations. `bills`: what is paid, how, and all bills. `plan`: another plan, or its end. */
export type Right = "manage" | "bills" | "plan";

export interface Role {
  id: string;
  name: string;
  /** What people with it may do, in one sentence. */
  text: string;
  /** Whoever has a higher one may do more. The highest is the owners', and one of them always stays. */
  rank: number;
  rights: readonly Right[];
}

export const roles: readonly Role[] = [
  {
    id: "owner",
    name: "Owner",
    text: "Can do everything, and alone decides about the plan and the end of the place.",
    rank: 4,
    rights: ["manage", "bills", "plan"],
  },
  {
    id: "admin",
    name: "Admin",
    text: "Invites and removes people, and says which keys there are.",
    rank: 3,
    rights: ["manage"],
  },
  {
    id: "holder",
    name: "Key holder",
    text: "Takes keys, brings them back, and sees who has the others.",
    rank: 2,
    rights: [],
  },
  {
    id: "bookkeeping",
    name: "Bookkeeping",
    text: "Sees the bills and how they are paid, and changes the card.",
    rank: 2,
    rights: ["bills"],
  },
  {
    id: "guest",
    name: "Guest",
    text: "Sees and takes only the keys that somebody has given them.",
    rank: 1,
    rights: [],
  },
];

export const roleOf = (id: string): Role | undefined => roles.find((role) => role.id === id);

export const rightsOf = (id: string): readonly Right[] => roleOf(id)?.rights ?? [];
