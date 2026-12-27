"use client";

import dynamic from "next/dynamic";

/** Next sends this page along with every other one, so what it is made of comes only when it is shown. */
export const NotFound = dynamic(() => import("./no-door").then((file) => file.NoDoor));
