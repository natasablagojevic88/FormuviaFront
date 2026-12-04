import { BpmBranch, BpmItemDto, BpmLink, BpmProcess, BpmProcessDto, BpmStep, BpmStepType, fromDto, startSteps } from "../../model/bpm";

/** Where a step of a run stands; the same values as BpmExecuteStatus on the server. */
export type RunStatus = "ACTIVE" | "SKIPPED" | "ACCEPT" | "REJECT" | "FORWARD" | "ERROR" | "END";

export const RUN_STATUSES: RunStatus[] = ["ACTIVE", "SKIPPED", "ACCEPT", "REJECT", "FORWARD", "ERROR", "END"];

/** One process started on a record (BpmProcessExecuteDTO). */
export interface ProcessRun {
  id: string;
  modelId: string;
  /** The name of the process, already translated. */
  modelName: string;
  executeTime: string;
  endTime: string | null;
  active: boolean;
}

/**
 * A step the run went through (BpmProcessExecuteItemDTO). parentId is the step that led to it, or the
 * task it was forwarded from (the same bpmItemId). The server may send the steps as a list, or as a
 * tree in children; either is read the same.
 *
 * The server sends the whole process as a tree (BpmProcessItemPreviewDTO): every step of the design in
 * item, under the step it follows, with previousAccepted for the branch. A step the run entered also
 * carries its id and status; one it has not reached has neither. A forwarded task has the task of the
 * next user under it, with the same item, and the steps after the task hang under the last of them.
 */
export interface RunStep {
  id: string;
  bpmItemId: string;
  bpmItemName: string;
  /** The kind of step, when the server sends it. */
  bpmItemType?: BpmStepType | null;
  enterTime: string;
  endTime: string | null;
  status: RunStatus;
  parentId: string | null;
  comment: string | null;
  error: string | null;
  /** In a tree: the branch this step hangs on under its parent, true after accepting, false after rejecting. */
  previousAccepted?: boolean | null;
  taskUserName?: string | null;
  taskUserSurname?: string | null;
  taskGroupName?: string | null;
  /** The step of the process as it was designed. */
  item?: BpmItemDto | null;
  children?: RunStep[];
}

/** One run with its steps (BpmProcessPreviewDTO), and the whole process as it was designed. */
export interface ProcessRunDetail extends ProcessRun {
  items: RunStep[];
  bpmModel?: BpmProcessDto | null;
}

/**
 * The tree of the whole process the server sends, split into the design and the steps the run entered;
 * a detail without it is returned as it came.
 */
export function fromPreviewTree(detail: ProcessRunDetail): ProcessRunDetail {
  if (detail.bpmModel || !(detail.items ?? []).some((node) => node.item)) {
    return detail;
  }
  const entered = new Map<string, RunStep>();
  const enter = (node: RunStep) => {
    if (node.id && node.status && !entered.has(node.id)) {
      entered.set(node.id, {
        ...node,
        bpmItemId: node.bpmItemId ?? node.item?.id ?? "",
        bpmItemName: node.item?.name ?? node.bpmItemName,
        bpmItemType: node.item?.type ?? node.bpmItemType ?? null,
        item: undefined,
        children: undefined,
      });
    }
  };
  // the forwards of a task are not steps of the design: what comes after them comes after the task
  const next = (node: RunStep): RunStep[] =>
    (node.children ?? []).flatMap((child) => {
      if (child.item && child.item.id === node.item?.id) {
        enter(child);
        return next(child);
      }
      return [child];
    });
  const design = (node: RunStep, previousAccept: boolean | null): BpmItemDto => {
    enter(node);
    return {
      ...node.item!,
      previousAccept,
      receiveNotification: node.item?.receiveNotification ?? [],
      changeColumns: node.item?.changeColumns ?? [],
      children: next(node).filter((child) => child.item).map((child) => design(child, child.previousAccepted ?? null)),
    };
  };
  const items = detail.items.filter((node) => node.item).map((node) => design(node, null));
  return {
    ...detail,
    items: [...entered.values()],
    bpmModel: { id: detail.modelId, modelId: "", name: detail.modelName, items },
  };
}

function byEnterTime(a: RunStep, b: RunStep): number {
  return String(a.enterTime ?? "").localeCompare(String(b.enterTime ?? ""));
}

/** The newest run first, as the history of a record is listed. */
export function newestFirst(runs: ProcessRun[] | null | undefined): ProcessRun[] {
  return [...(runs ?? [])].sort((a, b) => String(b.executeTime ?? "").localeCompare(String(a.executeTime ?? "")));
}

function person(name: string | null | undefined, surname: string | null | undefined, group: string | null | undefined): string {
  const user = [name, surname].filter((part) => !!part).join(" ");
  return [user, group].filter((part) => !!part).join(" · ");
}

/** Who the task was with: the user and the group, whichever the server sends. */
export function stepPerson(step: RunStep): string {
  return person(step.taskUserName, step.taskUserSurname, step.taskGroupName);
}

/** Whom a step is given to in the design, by the id of the step: the user and the group. */
export function plannedPeople(dto: BpmProcessDto | null | undefined): Map<string, string> {
  const people = new Map<string, string>();
  const walk = (item: BpmItemDto) => {
    const who = person(item.appUserName, item.appUserSurname, item.bpmGroupName);
    if (item.id && who) {
      people.set(item.id, who);
    }
    (item.children ?? []).forEach(walk);
  };
  (dto?.items ?? []).forEach(walk);
  return people;
}

/** Every step the run entered once, in the order they were entered, whether they came as a list or a tree. */
export function flatSteps(items: RunStep[] | null | undefined): RunStep[] {
  const byId = new Map<string, RunStep>();
  const walk = (step: RunStep) => {
    if (!byId.has(step.id)) {
      byId.set(step.id, step);
      (step.children ?? []).forEach(walk);
    }
  };
  (items ?? []).forEach(walk);
  return [...byId.values()].sort(byEnterTime);
}

/** Every time each step of the process was entered, oldest first: a forwarded task more than once. */
export function historyByItem(items: RunStep[] | null | undefined): Map<string, RunStep[]> {
  const history = new Map<string, RunStep[]>();
  flatSteps(items).forEach((step) => history.set(step.bpmItemId, [...(history.get(step.bpmItemId) ?? []), step]));
  return history;
}

/** Where a step of the board stands now: the last time it was entered. */
export function currentOf(history: RunStep[] | undefined): RunStep | null {
  return history?.length ? history[history.length - 1] : null;
}

/**
 * Whether a step went out on that way: a task along the branch of its decision, any other step once
 * it ended. A task closed because the step after it was entered from elsewhere went nowhere itself.
 */
export function wentOut(step: BpmStep, current: RunStep | null, branch: BpmBranch | string | undefined): boolean {
  if (step.type === "TASK") {
    return (current?.status === "ACCEPT" && branch === "accept") || (current?.status === "REJECT" && branch === "reject");
  }
  return current?.status === "END" && branch === "next";
}

/** The arrows the run itself tells: from the step that led to a step, through parentId or the tree. */
function arrowsOfRun(items: RunStep[] | null | undefined): { from: RunStep; to: RunStep; accept: boolean | null }[] {
  const flat = flatSteps(items);
  const byId = new Map(flat.map((step) => [step.id, step]));
  const arrows = new Map<string, { from: RunStep; to: RunStep; accept: boolean | null }>();
  const add = (from: RunStep | undefined, to: RunStep) => {
    if (!from || from.bpmItemId === to.bpmItemId) {
      return;
    }
    const accept = to.previousAccepted ?? (from.status === "ACCEPT" ? true : from.status === "REJECT" ? false : null);
    const key = `${from.bpmItemId}>${to.bpmItemId}`;
    if (!arrows.has(key)) {
      arrows.set(key, { from, to, accept });
    }
  };
  flat.forEach((step) => {
    add(step.parentId ? byId.get(step.parentId) : undefined, step);
    (step.children ?? []).forEach((child) => add(step, child));
  });
  return [...arrows.values()];
}

/**
 * The process as far as the run tells it, for when the server sends no design: the steps the run
 * entered and the arrows between them. Without bpmItemType a step is a task when it was decided or
 * waits for a decision; what any other step is cannot be told. A process that has ended ends after
 * every step that went out and led nowhere.
 */
export function designFromRun(detail: ProcessRunDetail): { process: BpmProcess; unknownType: Set<string> } {
  const history = historyByItem(detail.items);
  const arrows = arrowsOfRun(detail.items);
  const unknownType = new Set<string>();
  const steps: BpmStep[] = [...history.entries()].map(([key, chain]) => {
    const decided = arrows.some((arrow) => arrow.from.bpmItemId === key && arrow.accept !== null);
    let type = chain.find((one) => one.bpmItemType)?.bpmItemType ?? null;
    if (!type) {
      const task = decided || chain.some((one) =>
        ["ACTIVE", "ACCEPT", "REJECT", "FORWARD"].includes(one.status) || !!one.taskUserName || !!one.taskGroupName);
      type = task ? "TASK" : "EXECUTE_PROCEDURE";
      if (!task) {
        unknownType.add(key);
      }
    }
    return {
      key, id: key, name: chain[0].bpmItemName ?? "", type, givenTo: "user",
      isAcceptEnd: false, isRejectEnd: false, atLeastEnter: 1, receiveNotification: [], changeColumns: [],
    };
  });
  const typeOf = new Map(steps.map((step) => [step.key, step.type]));
  const links: BpmLink[] = arrows.map((arrow) => ({
    from: arrow.from.bpmItemId,
    to: arrow.to.bpmItemId,
    branch: typeOf.get(arrow.from.bpmItemId) !== "TASK" ? "next" : arrow.accept === false ? "reject" : "accept",
  }));
  if (!detail.active) {
    for (const step of steps) {
      const current = currentOf(history.get(step.key));
      const branch: BpmBranch = step.type !== "TASK" ? "next" : current?.status === "REJECT" ? "reject" : "accept";
      if (wentOut(step, current, branch) && !links.some((link) => link.from === step.key && link.branch === branch)) {
        if (branch === "reject") {
          step.isRejectEnd = true;
        } else {
          step.isAcceptEnd = true;
        }
      }
    }
  }
  return { process: { id: detail.modelId, modelId: "", name: detail.modelName, steps, links }, unknownType };
}

/** The process on the board with what the run did on it. */
export interface RunBoard {
  process: BpmProcess;
  /** What each box on the board was in the run, by the key of the box. */
  history: Map<string, RunStep[]>;
  /** The arrows the run went along, as "from>to" with "start" for the start of the process. */
  taken: Set<string>;
  /** The arrows from a forwarded task to the task of the next user. */
  forwards: Set<string>;
  /** Steps whose kind is not known (no design and no bpmItemType). */
  unknownType: Set<string>;
  /** Whom each step of the design is given to, by the key of the box, for the steps the run has not reached. */
  planned: Map<string, string>;
}

/** The box of the n-th forward of a task; the task as it was first entered keeps the key of its step. */
export function forwardKey(key: string, n: number): string {
  return n === 0 ? key : `${key}~${n}`;
}

/**
 * A forwarded task gets a box for every user it went to, one under the other with a forward arrow
 * between them. The last one decided, so the steps after the task and its ends of the process hang
 * under it.
 */
function splitForwards(process: BpmProcess, chains: Map<string, RunStep[]>): Set<string> {
  const forwards = new Set<string>();
  for (const [key, chain] of chains) {
    const original = process.steps.find((step) => step.key === key);
    if (!original || chain.length < 2) {
      continue;
    }
    const last = forwardKey(key, chain.length - 1);
    process.links.filter((link) => link.from === key).forEach((link) => (link.from = last));
    const at = process.steps.indexOf(original);
    const copies = chain.slice(1).map((_, i) => ({ ...original, key: forwardKey(key, i + 1), id: null }));
    copies[copies.length - 1].isAcceptEnd = original.isAcceptEnd;
    copies[copies.length - 1].isRejectEnd = original.isRejectEnd;
    original.isAcceptEnd = false;
    original.isRejectEnd = false;
    process.steps.splice(at + 1, 0, ...copies);
    for (let i = 0; i < copies.length; i++) {
      const from = forwardKey(key, i);
      const to = forwardKey(key, i + 1);
      process.links.push({ from, to, branch: "accept" });
      forwards.add(`${from}>${to}`);
    }
  }
  return forwards;
}

/**
 * The whole process as it was designed (or, without the design, as far as the run tells it), with the
 * run laid over it: what each box was in the run, and which arrows it went along. An arrow is taken
 * when the step it leaves went out on its way and the step it leads to was entered - the rule the
 * server follows when it moves on.
 */
export function runBoard(received: ProcessRunDetail): RunBoard {
  const detail = fromPreviewTree(received);
  const fromRun = detail.bpmModel ? null : designFromRun(detail);
  const process = detail.bpmModel ? fromDto(detail.bpmModel) : fromRun!.process;
  const chains = historyByItem(detail.items);
  const forwards = splitForwards(process, chains);

  const history = new Map<string, RunStep[]>();
  chains.forEach((chain, key) => chain.forEach((step, n) => history.set(forwardKey(key, n), [step])));

  const taken = new Set<string>(forwards);
  startSteps(process).filter((step) => history.has(step.key)).forEach((step) => taken.add(`start>${step.key}`));
  for (const link of process.links) {
    const from = process.steps.find((step) => step.key === link.from);
    if (from && !forwards.has(`${link.from}>${link.to}`) && history.has(link.to)
      && wentOut(from, currentOf(history.get(link.from)), link.branch)) {
      taken.add(`${link.from}>${link.to}`);
    }
  }
  return { process, history, taken, forwards, unknownType: fromRun?.unknownType ?? new Set(), planned: plannedPeople(detail.bpmModel) };
}
