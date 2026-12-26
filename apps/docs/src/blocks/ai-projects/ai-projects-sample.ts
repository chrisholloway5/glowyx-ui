"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Project, ProjectChat, ProjectFile, Space } from "./ai-projects-types";

export interface Sample {
  /** The project that is open at first, `null` for the list of all. */
  openId: string | null;
  projects: readonly Project[];
  /** Stands under a question that was asked, since nobody answers it. */
  unanswered: string;
}

const DAY = 86_400_000;
const never = () => () => {};
let arrived: number | undefined;

/**
 * Projects that are kept in the page, and are as before once it is loaded again. A question begins a
 * conversation in the list, which says that no model has read it. Once yours are there, this file can go.
 */
export function useSampleSpace({ openId: first, projects: given, unanswered }: Sample): Space {
  const [openId, openProject] = useState(first);
  const [projects, setProjects] = useState(given);
  /** Chats and files that were taken out, to bring them back. */
  const out = useRef<{ chats: ProjectChat[]; files: ProjectFile[] }>({ chats: [], files: [] });
  const count = useRef(0);

  // The days of the sample come along with the calendar.
  const newest = Math.max(0, ...given.map(({ updatedAt }) => updatedAt));
  const arrival = useSyncExternalStore(
    never,
    () => {
      arrived ??= Date.now();
      return arrived;
    },
    () => newest,
  );
  const later = newest && Math.max(0, Math.floor((arrival - newest) / DAY)) * DAY;

  return useMemo(() => {
    const newId = () => {
      count.current += 1;
      return `new-${count.current}`;
    };
    const change = (id: string | null, how: (project: Project) => Partial<Project>) =>
      setProjects((all) => all.map((one) => (one.id === id ? { ...one, ...how(one) } : one)));
    const day = (time: number) => (time <= newest ? time + later : time);
    const find = (id: string | null) => projects.find((one) => one.id === id);

    return {
      projects: projects.map((project) => ({
        ...project,
        updatedAt: day(project.updatedAt),
        ...(project.instructionsAt !== undefined && {
          instructionsAt: day(project.instructionsAt),
        }),
        chats: project.chats
          .map((chat) => ({
            ...chat,
            updatedAt: day(chat.updatedAt),
            ...(chat.startedAt !== undefined && { startedAt: day(chat.startedAt) }),
          }))
          .sort((one, other) => other.updatedAt - one.updatedAt),
      })),
      openId,
      openProject,
      ask: (id, question) => {
        const chat = newId();
        const time = Date.now();
        change(id, ({ chats }) => ({
          updatedAt: time,
          chats: [
            {
              id: chat,
              title: question,
              href: `/chat/${chat}`,
              preview: unanswered,
              startedAt: time,
              updatedAt: time,
            },
            ...chats,
          ],
        }));
      },
      createProject: (details) => {
        const id = newId();
        const time = Date.now();
        setProjects((all) => [
          { ...details, id, instructions: "", updatedAt: time, chats: [], files: [] },
          ...all,
        ]);
        openProject(id);
      },
      changeProject: (id, details) => change(id, () => details),
      changeInstructions: (id, instructions) =>
        change(id, () => ({ instructions, instructionsAt: Date.now() })),
      putAway: (id, isAway) => change(id, () => ({ isAway })),
      deleteProject: (id) => {
        setProjects((all) => all.filter((one) => one.id !== id));
        openProject(null);
      },
      addFiles: (id, files) =>
        change(id, (project) => ({
          files: [
            // Nothing is sent, and nobody reads them.
            ...files.map(({ name, size }) => ({
              id: newId(),
              name,
              size,
              status: "ready" as const,
            })),
            ...project.files,
          ],
        })),
      removeFile: (id, file) => {
        const one = find(id)?.files.find((each) => each.id === file);
        if (one) out.current.files.push(one);
        change(id, ({ files }) => ({ files: files.filter((each) => each.id !== file) }));
      },
      restoreFile: (id, file) => {
        const one = out.current.files.find((each) => each.id === file);
        if (one) change(id, ({ files }) => ({ files: [one, ...files] }));
      },
      moveChat: (id, from, to) => {
        const chat =
          find(from)?.chats.find((one) => one.id === id) ??
          out.current.chats.find((one) => one.id === id);
        if (!chat) return;
        if (to === null) out.current.chats.push(chat);
        change(from, ({ chats }) => ({ chats: chats.filter((one) => one.id !== id) }));
        change(to, ({ chats }) => ({ chats: [chat, ...chats] }));
      },
    };
  }, [projects, openId, unanswered, later, newest]);
}
