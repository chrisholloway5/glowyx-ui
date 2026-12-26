// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { AiProjects } from "./ai-projects";
import * as data from "./ai-projects-data";
import type { Project, ProjectChat, ProjectFile, Space } from "./ai-projects-types";

beforeAll(() => {
  installObserverMocks();
  // Which jsdom has not.
  Element.prototype.scrollIntoView = vi.fn();
  // The day of the sample.
  vi.useFakeTimers({ now: Date.parse(data.now), toFake: ["Date"] });
});
afterAll(() => void vi.useRealTimers());
afterEach(() => {
  cleanup();
  // Unsent words.
  sessionStorage.clear();
});

const day = Date.parse(data.now);
const chat = (id: string, more: Partial<ProjectChat> = {}): ProjectChat => ({
  id,
  title: `Chat ${id}`,
  href: `/chat/${id}`,
  updatedAt: day,
  ...more,
});
const file = (id: string, more: Partial<ProjectFile> = {}): ProjectFile => ({
  id,
  name: `${id}.txt`,
  size: 1000,
  status: "ready",
  ...more,
});
const project = (more: Partial<Project> = {}): Project => ({
  id: "one",
  name: "One",
  instructions: "Be brief.",
  chats: [chat("a"), chat("b")],
  files: [file("plan")],
  updatedAt: day,
  ...more,
});
const spaceWith = (one: Project, more: Partial<Space> = {}): Space => ({
  projects: [one, project({ id: "two", name: "Two" })],
  openId: one.id,
  openProject: vi.fn(),
  ask: vi.fn(),
  createProject: vi.fn(),
  changeProject: vi.fn(),
  changeInstructions: vi.fn(),
  putAway: vi.fn(),
  deleteProject: vi.fn(),
  invite: vi.fn(),
  addFiles: vi.fn(),
  removeFile: vi.fn(),
  restoreFile: vi.fn(),
  retryFile: vi.fn(),
  moveChat: vi.fn(),
  ...more,
});

testSectionContract(AiProjects, {
  landmark: "none",
  level: 1,
  looks: [
    { sample: { ...data.sample, openId: null } },
    { sample: { ...data.sample, openId: null, projects: [] } },
    { sample: { ...data.sample, openId: "roof" } },
    { sample: { ...data.sample, openId: "fair-2025" } },
    { sample: { ...data.sample, openId: "gone" } },
    { loading: true },
  ],
  data,
  // The first look is one project. The others stand in the list, which a test below opens.
  later: [
    data.text.title,
    data.text.emptyTitle,
    data.text.empty,
    data.timeZone,
    data.uploads.accept,
    ...textsIn([data.sample.projects.slice(1), data.sample.openId, data.sample.unanswered]),
    ...textsIn(data.sample.projects[0]?.instructions.split("\n\n")),
    data.sample.projects[0]?.instructions ?? "",
  ],
});

const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your question" });
const chats = () => screen.getByRole("region", { name: "Chats" });
const files = () => screen.getByRole("region", { name: "Files" });
const press = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));
const choose = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole("menuitem", { name }));
const input = () => document.querySelector<HTMLInputElement>("input[type=file]") as Element;

describe("what goes along", () => {
  it("is named below the box, and leads to where it stands", async () => {
    render(<AiProjects space={spaceWith(project())} />);
    await press("1 file");
    expect(document.activeElement).toBe(within(files()).getByRole("heading"));
    await press("Instructions");
    expect(document.activeElement?.textContent).toBe("Instructions");
  });

  it("counts only the files that can be read, and says that others stay behind", () => {
    const shelf = [file("a"), file("b", { status: "reading" }), file("c", { status: "failed" })];
    render(<AiProjects space={spaceWith(project({ instructions: " ", files: shelf }))} />);
    expect(screen.getByRole("button", { name: "1 file" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Instructions" })).toBeNull();
    expect(screen.getByText(data.labels.alongNot(2))).toBeTruthy();
  });

  it("is said to be nothing in a new project", () => {
    render(<AiProjects space={spaceWith(project({ instructions: "", files: [], chats: [] }))} />);
    expect(screen.getByText(data.labels.alongNothing)).toBeTruthy();
    expect(screen.getByText(data.labels.noChats)).toBeTruthy();
    expect(screen.getByText("Only you.")).toBeTruthy();
  });

  it("marks the chats that began before the instructions were changed", () => {
    const one = project({
      instructionsAt: day - 1000,
      chats: [chat("new", { startedAt: day }), chat("old", { startedAt: day - 2000 }), chat("?")],
    });
    render(<AiProjects space={spaceWith(one)} />);
    expect(
      within(chats())
        .getAllByRole("listitem")
        .map((row) => row.textContent?.includes(data.labels.before)),
    ).toEqual([false, true, false]);
  });
});

describe("asking", () => {
  it("goes into the open project, and what couldn't be sent stays", async () => {
    const ask = vi.fn(() => false);
    render(<AiProjects space={spaceWith(project({ id: "kept" }), { ask })} />);
    await userEvent.type(box(), "When?{Enter}");
    expect(ask).toHaveBeenCalledWith("kept", "When?");
    expect(box().value).toBe("When?");
  });

  it("puts a chat first in the sample, which says that no model has read it", async () => {
    render(<AiProjects />);
    await userEvent.type(box(), "Who rings the bell?{Enter}");
    const [first] = within(chats()).getAllByRole("listitem");
    expect(first?.textContent).toContain("Who rings the bell?");
    expect(first?.textContent).toContain(data.sample.unanswered);
    expect(box().value).toBe("");
  });

  it("isn't there in a project that was put away, and nothing can be added", () => {
    render(<AiProjects space={spaceWith(project({ isAway: true }))} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add files" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Change the instructions" })).toBeNull();
    expect(screen.getByText(data.labels.isAway)).toBeTruthy();
  });
});

describe("the instructions", () => {
  const field = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Instructions" });

  it("are written in their place, and the focus goes back when they are kept", async () => {
    const changeInstructions = vi.fn();
    render(<AiProjects space={spaceWith(project(), { changeInstructions })} />);
    await press("Change the instructions");
    expect(document.activeElement).toBe(field());
    await userEvent.type(field(), " Be kind.");
    await press("Save");
    expect(changeInstructions).toHaveBeenCalledWith("one", "Be brief. Be kind.");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Change the instructions" }),
    );
  });

  it("stay open with every word when they couldn't be saved", async () => {
    const changeInstructions = vi.fn(() => Promise.reject(new Error("offline")));
    render(<AiProjects space={spaceWith(project(), { changeInstructions })} />);
    await press("Change the instructions");
    await userEvent.type(field(), " Be kind.");
    await press("Save");
    expect(await screen.findByText(data.labels.notSaved)).toBeTruthy();
    expect(field().value).toBe("Be brief. Be kind.");
  });

  it("aren't sent when they are too long", async () => {
    const changeInstructions = vi.fn();
    render(<AiProjects space={spaceWith(project(), { changeInstructions })} instructionsMax={9} />);
    await press("Change the instructions");
    await userEvent.type(field(), "!");
    await press("Save");
    expect(changeInstructions).not.toHaveBeenCalled();
    expect(screen.getByText(data.labels.tooLong)).toBeTruthy();
  });
});

describe("the files", () => {
  const add = (...added: File[]) => fireEvent.change(input(), { target: { files: added } });
  const text = (name: string, size: number) =>
    new File(["a".repeat(size)], name, { type: "text/plain" });

  it("are refused by name when they are too large, or more than there is room for", () => {
    const addFiles = vi.fn();
    render(
      <AiProjects
        space={spaceWith(project(), { addFiles })}
        uploads={{ accept: ".txt", maxSize: 900, room: 1500 }}
      />,
    );
    const [good, late] = [text("good.txt", 400), text("late.txt", 200)];
    add(good, late, text("large.txt", 901), new File(["a"], "photo.exe"));
    expect(addFiles).toHaveBeenCalledWith("one", [good]);
    expect(within(files()).getByRole("status").textContent).toBe(
      "photo.exe is of a kind that can't be read here. large.txt is too large. A file may have 900 bytes at most. late.txt has 200 bytes, and 100 bytes are left. Take something out first.",
    );
  });

  it("can't be dropped in where nobody may add any, and that is said", () => {
    render(<AiProjects space={spaceWith(project(), { addFiles: undefined } as never)} />);
    expect(screen.queryByRole("button", { name: "Add files" })).toBeNull();
    fireEvent.drop(box().closest("form") as Element, {
      dataTransfer: {
        files: [text("plan.txt", 3)],
        items: [],
        types: ["Files"],
        getData: () => "",
      },
    });
    expect(screen.getByText(data.labels.noUploads)).toBeTruthy();
  });

  it("come back with Undo", async () => {
    render(<AiProjects />);
    await press("Take Budget 2027.xlsx out");
    // The button that was pressed is gone.
    expect(document.activeElement).toBe(within(files()).getByRole("heading"));
    expect(within(files()).queryByText("Budget 2027.xlsx")).toBeNull();
    expect(screen.getByRole("button", { name: "4 files" })).toBeTruthy();
    await press("Undo");
    expect(within(files()).getByText("Budget 2027.xlsx")).toBeTruthy();
    expect(document.activeElement).toBe(within(files()).getByRole("heading"));
  });
});

describe("the chats", () => {
  it("of a hundred with one title are told apart by what was asked, and found by it", async () => {
    const many = Array.from({ length: 100 }, (_, at) =>
      chat(`${at}`, { title: "Letter", preview: `Number ${at}.` }),
    );
    render(<AiProjects space={spaceWith(project({ chats: many }))} />);
    expect(within(chats()).getAllByRole("listitem")).toHaveLength(10);
    await press("Show all 100 chats");
    expect(within(chats()).getAllByRole("listitem")).toHaveLength(100);
    expect(document.activeElement?.textContent).toContain("Number 10.");
    const search = screen.getByRole("searchbox", { name: "Search in these chats" });
    await userEvent.type(search, "letter 77");
    expect(within(chats()).getAllByRole("listitem")).toHaveLength(1);
    await userEvent.type(search, "x");
    expect(screen.getByText("No chat has “letter 77x”.")).toBeTruthy();
  });

  it("move into another project and back", async () => {
    const moveChat = vi.fn();
    render(<AiProjects space={spaceWith(project(), { moveChat })} />);
    await press("Options for Chat a");
    await choose("Move to");
    await choose("Two");
    expect(moveChat).toHaveBeenLastCalledWith("a", "one", "two");
    expect(screen.getAllByText("Chat a is in Two now.").length).toBeGreaterThan(0);
    await press("Undo");
    expect(moveChat).toHaveBeenLastCalledWith("a", "two", "one");
  });
});

describe("a project", () => {
  it("opens from the list, with the focus on its name, and leads back", async () => {
    render(<AiProjects />);
    await press("All projects");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Projects" }));
    await press("Parish newsletter");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
    expect(screen.getByRole("heading", { name: "Parish newsletter" })).toBeTruthy();
    expect(screen.getByText("Questions for the new baker")).toBeTruthy();
  });

  it("needs a name, and is open and empty once it is made", async () => {
    render(<AiProjects sample={{ ...data.sample, openId: null }} />);
    await press("New project");
    await userEvent.click(await screen.findByRole("button", { name: "Make the project" }));
    expect(screen.getByText(data.labels.nameMissing)).toBeTruthy();
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "Choir");
    await userEvent.click(screen.getByRole("button", { name: "Make the project" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Choir" })).toBeTruthy();
    expect(screen.getByText(data.labels.noChats)).toBeTruthy();
  });

  it("is deleted only after the number of what goes with it, and not when the server says no", async () => {
    const deleteProject = vi.fn(() => Promise.resolve(false));
    const people = [{ name: "Ada" }, { name: "Tom" }];
    render(<AiProjects space={spaceWith(project({ people }), { deleteProject })} />);
    await press("Options for this project");
    await choose("Delete");
    const window = await screen.findByRole("alertdialog", { name: "Delete One?" });
    expect(window.textContent).toContain("Its 2 chats and 1 file are deleted for all 2 people");
    expect(deleteProject).not.toHaveBeenCalled();
    await userEvent.click(within(window).getByRole("button", { name: "Delete" }));
    expect(within(window).getByText(data.labels.notDeleted)).toBeTruthy();
  });

  it("that is put away stands below the others, and comes back", async () => {
    render(<AiProjects />);
    await press("Options for this project");
    await choose("Put away");
    expect(screen.queryByRole("button", { name: "Village fair 2027" })).toBeNull();
    await press("Put away (2)");
    expect(screen.getByRole("button", { name: "Village fair 2027" })).toBeTruthy();
    await press("Undo");
    expect(screen.getByRole("button", { name: "Put away (1)" })).toBeTruthy();
  });

  it("has an address where the app gives one", async () => {
    const openProject = vi.fn();
    render(
      <AiProjects
        space={spaceWith(project(), { openId: null, openProject })}
        hrefOf={(id) => (id ? `/projects/${id}` : "/projects")}
      />,
    );
    const link = screen.getByRole("link", { name: "Two" });
    expect(link.getAttribute("href")).toBe("/projects/two");
    await act(async () => void fireEvent.click(link));
    expect(openProject).toHaveBeenCalledWith("two");
  });
});
