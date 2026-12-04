import { describe, expect, it } from "vitest";
import { BpmItemDto, BpmStep } from "../../model/bpm";
import { ProcessRun, ProcessRunDetail, RunStatus, RunStep, historyByItem, newestFirst, runBoard, stepPerson, wentOut } from "./process-run";

/** A step of the run; bpmItemId is the step of the process it is. */
function step(id: string, bpmItemId: string, status: RunStatus, enterTime: string, parentId: string | null = null, extra: Partial<RunStep> = {}): RunStep {
  return { id, bpmItemId, bpmItemName: bpmItemId, enterTime, endTime: null, status, parentId, comment: null, error: null, ...extra };
}

function run(items: RunStep[], active = true, bpmModel: ProcessRunDetail["bpmModel"] = null): ProcessRunDetail {
  return { id: "r", modelId: "p", modelName: "Nabavka", executeTime: "2026-12-01T10:00:00", endTime: null, active, items, bpmModel };
}

function design(id: string, type: BpmItemDto["type"], children: BpmItemDto[] = [], extra: Partial<BpmItemDto> = {}): BpmItemDto {
  return { id, name: id, type, isAcceptEnd: false, isRejectEnd: false, receiveNotification: [], changeColumns: [], children, ...extra };
}

const task = { type: "TASK" } as BpmStep;
const procedure = { type: "EXECUTE_PROCEDURE" } as BpmStep;

describe("process run", () => {
  it("a task goes out along its decision, any other step once it ended", () => {
    const at = (status: RunStatus) => step("x", "X", status, "t");
    expect(wentOut(task, at("ACCEPT"), "accept")).toBe(true);
    expect(wentOut(task, at("ACCEPT"), "reject")).toBe(false);
    expect(wentOut(task, at("REJECT"), "reject")).toBe(true);
    // a task closed because the step after it was entered from elsewhere went nowhere itself
    expect(wentOut(task, at("END"), "accept")).toBe(false);
    expect(wentOut(procedure, at("END"), "next")).toBe(true);
    for (const status of ["ACTIVE", "SKIPPED", "ERROR", "FORWARD"] as RunStatus[]) {
      expect(wentOut(task, at(status), "accept")).toBe(false);
      expect(wentOut(procedure, at(status), "next")).toBe(false);
    }
    expect(wentOut(task, null, "accept")).toBe(false);
  });

  it("the whole design is drawn, the run laid over it", () => {
    const detail = run([step("a", "A", "ACCEPT", "2026-12-01T10:00:00"), step("b", "B", "ACTIVE", "2026-12-01T10:01:00", "a")], true,
      { id: "p", modelId: "m", name: "Nabavka", items: [design("A", "TASK", [
        design("B", "TASK", [], { previousAccept: true, isAcceptEnd: true, isRejectEnd: true }),
        design("C", "SEND_NOTIFICATION", [], { previousAccept: false, isAcceptEnd: true }),
      ])] });
    const board = runBoard(detail);
    expect(board.process.steps.map((one) => one.key)).toEqual(["A", "B", "C"]);
    expect(board.history.has("C")).toBe(false);
    expect([...board.taken].sort()).toEqual(["A>B", "start>A"]);
  });

  it("the whole process may come as one tree, the steps not reached without a status", () => {
    const node = (item: BpmItemDto, entry: Partial<RunStep> | null, previousAccepted: boolean | null, children: RunStep[] = []) =>
      ({ ...(entry ?? {}), item, previousAccepted, children }) as RunStep;
    const A = design("A", "TASK");
    const B = design("B", "TASK");
    const C = design("C", "TASK", [], { isAcceptEnd: true, appUserName: "Ana", appUserSurname: "Ilić", bpmGroupName: "Nabavka" });
    const D = design("D", "EXECUTE_PROCEDURE", [], { isAcceptEnd: true });
    const detail = run([node(A, step("a", "A", "ACCEPT", "2026-12-01T10:00:00"), null, [
      node(B, step("b1", "B", "FORWARD", "2026-12-01T10:01:00", "a"), true, [
        node(B, step("b2", "B", "ACTIVE", "2026-12-01T10:02:00", "b1"), true, [node(D, null, true)]),
      ]),
      node(C, null, false),
    ])]);
    const board = runBoard(detail);
    expect(board.process.steps.map((one) => one.key)).toEqual(["A", "B", "B~1", "D", "C"]);
    expect(board.process.links).toContainEqual({ from: "A", to: "C", branch: "reject" });
    expect(board.process.links).toContainEqual({ from: "B~1", to: "D", branch: "accept" });
    expect([...board.history.keys()]).toEqual(["A", "B", "B~1"]);
    expect([...board.taken].sort()).toEqual(["A>B", "B>B~1", "start>A"]);
    expect(board.process.steps.find((one) => one.key === "D")!.isAcceptEnd).toBe(true);
    expect(board.unknownType.size).toBe(0);
    // whom a step not reached yet is given to comes from its design
    expect(board.planned.get("C")).toBe("Ana Ilić · Nabavka");
    expect(board.planned.has("D")).toBe(false);
  });

  it("a step where branches meet is reached only along the branches that went out", () => {
    // b was rejected, c accepted; join is on the accept branch of both
    const join = design("J", "TASK", [], { previousAccept: true, isAcceptEnd: true, isRejectEnd: true });
    const detail = run([
      step("s", "S", "END", "2026-12-01T10:00:00"),
      step("b", "B", "REJECT", "2026-12-01T10:01:00", "s"),
      step("c", "C", "ACCEPT", "2026-12-01T10:02:00", "s"),
      step("j", "J", "ACTIVE", "2026-12-01T10:03:00", "c"),
    ], true, { id: "p", modelId: "m", name: "Nabavka", items: [design("S", "EXECUTE_PROCEDURE", [
      design("B", "TASK", [join], { isRejectEnd: true }),
      design("C", "TASK", [join], { isRejectEnd: true }),
    ])] });
    expect([...runBoard(detail).taken].sort()).toEqual(["C>J", "S>B", "S>C", "start>S"]);
  });

  it("without a design the board is drawn from the steps the run entered, as a list or as a tree", () => {
    const list = run([
      step("s", "S", "END", "2026-12-01T10:00:00"),
      step("b", "B", "REJECT", "2026-12-01T10:01:00", "s", { taskGroupName: "Nabavka" }),
      step("n", "N", "END", "2026-12-01T10:02:00", "b"),
    ]);
    const tree = run([{ ...list.items[0], children: [{ ...list.items[1], children: [{ ...list.items[2], previousAccepted: false }] }] }]);
    for (const detail of [list, tree]) {
      const board = runBoard(detail);
      expect(board.process.steps.map((one) => [one.key, one.type])).toEqual([["S", "EXECUTE_PROCEDURE"], ["B", "TASK"], ["N", "EXECUTE_PROCEDURE"]]);
      expect(board.process.links).toEqual([{ from: "S", to: "B", branch: "next" }, { from: "B", to: "N", branch: "reject" }]);
      expect([...board.taken].sort()).toEqual(["B>N", "S>B", "start>S"]);
      expect([...board.unknownType].sort()).toEqual(["N", "S"]);
    }
  });

  it("without a design a process that has ended ends after the steps that led nowhere", () => {
    const board = runBoard(run([
      step("t", "T", "ACCEPT", "2026-12-01T10:00:00"),
      step("u", "U", "REJECT", "2026-12-01T10:00:00"),
      step("s", "S", "SKIPPED", "2026-12-01T10:00:00"),
    ], false));
    expect(board.process.steps.map((one) => [one.key, one.isAcceptEnd, one.isRejectEnd])).toEqual([
      ["T", true, false], ["U", false, true], ["S", false, false],
    ]);
    // while it runs nothing has ended yet
    expect(runBoard(run([step("t", "T", "ACCEPT", "2026-12-01T10:00:00")])).process.steps[0].isAcceptEnd).toBe(false);
  });

  it("a forwarded task gets a box for each user, the steps after it hang under the last one", () => {
    const board = runBoard(run([
      step("t1", "T", "FORWARD", "2026-12-01T10:00:00"),
      step("t2", "T", "ACCEPT", "2026-12-01T10:05:00", "t1"),
      step("n", "N", "ACTIVE", "2026-12-01T10:06:00", "t2"),
    ]));
    expect(board.process.steps.map((one) => one.key)).toEqual(["T", "T~1", "N"]);
    expect(board.process.links).toEqual([
      { from: "T~1", to: "N", branch: "accept" },
      { from: "T", to: "T~1", branch: "accept" },
    ]);
    expect([...board.forwards]).toEqual(["T>T~1"]);
    expect([...board.taken].sort()).toEqual(["T>T~1", "T~1>N", "start>T"]);
    expect(board.history.get("T")!.map((one) => one.status)).toEqual(["FORWARD"]);
    expect(board.history.get("T~1")!.map((one) => one.status)).toEqual(["ACCEPT"]);
  });

  it("the ends of a forwarded task move to its last box", () => {
    const board = runBoard(run([
      step("t1", "T", "FORWARD", "2026-12-01T10:00:00"),
      step("t2", "T", "ACTIVE", "2026-12-01T10:05:00", "t1"),
    ], true, { id: "p", modelId: "m", name: "Nabavka", items: [design("T", "TASK", [], { isAcceptEnd: true, isRejectEnd: true })] }));
    expect(board.process.steps.map((one) => [one.key, one.isAcceptEnd, one.isRejectEnd])).toEqual([
      ["T", false, false], ["T~1", true, true],
    ]);
  });

  it("a step sent under several parents counts once", () => {
    const shared = step("j", "J", "END", "2026-12-01T10:03:00");
    const history = historyByItem([
      { ...step("b", "B", "END", "t1"), children: [shared] },
      { ...step("c", "C", "END", "t2"), children: [shared] },
    ]);
    expect(history.get("J")!.length).toBe(1);
  });

  it("runs come newest first", () => {
    const one = (id: string, executeTime: string): ProcessRun =>
      ({ id, modelId: "m", modelName: id, executeTime, endTime: null, active: true });
    expect(newestFirst([one("old", "2026-11-01T08:00:00"), one("new", "2026-12-01T08:00:00")]).map((r) => r.id))
      .toEqual(["new", "old"]);
    expect(newestFirst(undefined)).toEqual([]);
  });

  it("the user of a task and its group", () => {
    const t = step("t", "T", "ACTIVE", "t");
    expect(stepPerson(t)).toBe("");
    expect(stepPerson({ ...t, taskGroupName: "Nabavka" })).toBe("Nabavka");
    expect(stepPerson({ ...t, taskUserName: "Ana", taskUserSurname: "Ilić" })).toBe("Ana Ilić");
    expect(stepPerson({ ...t, taskUserName: "Ana", taskUserSurname: "Ilić", taskGroupName: "Nabavka" })).toBe("Ana Ilić · Nabavka");
  });
});
