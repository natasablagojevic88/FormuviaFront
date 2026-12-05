import { JobLogStatus } from "../../job/jobs-page/jobs-page";

/** A task waiting for the current user (HomeDTO.tasks). */
export interface HomeTask {
  /** Opens the task; a task without it leads to the list of tasks. */
  id?: string | null;
  taskName: string;
  enterTime?: string | null;
  /** true: taken by this user; false: still waiting in one of the user's groups. */
  isAssignedByMe?: boolean | null;
}

/** A job of the schedule the user may see, with its last run (HomeDTO.jobs). */
export interface HomeJob {
  name: string;
  status?: JobLogStatus | null;
  lastEndDate?: string | null;
}

export type TrackAction = "INSERT" | "UPDATE" | "DELETE";

/** A record of a model table the user changed lately (HomeDTO.tracks). */
export interface HomeTrack {
  /** The record and its table: not shown, they only open the record. */
  id: string;
  modelId: string;
  /** Name of the table, translated by the server. */
  name: string;
  action: TrackAction;
  changeTime?: string | null;
}

export interface HomeData {
  tasks?: HomeTask[] | null;
  jobs?: HomeJob[] | null;
  tracks?: HomeTrack[] | null;
}

/** The three cards of the start page; a card with nothing in it is not shown. */
export interface HomeCards {
  tasks: HomeTask[];
  jobs: HomeJob[];
  tracks: HomeTrack[];
}

export function homeCards(data: HomeData | null | undefined): HomeCards {
  return { tasks: data?.tasks ?? [], jobs: data?.jobs ?? [], tracks: data?.tracks ?? [] };
}

export function hasCards(cards: HomeCards): boolean {
  return cards.tasks.length > 0 || cards.jobs.length > 0 || cards.tracks.length > 0;
}

/** Where a click on a task leads: the task itself, or the list when the server sent no id. */
export function taskLink(task: HomeTask): string {
  return task.id ? `/task/${task.id}` : "/task/list";
}

/** A deleted record is gone: its row stays in the list, but there is nothing to open. */
export function canOpen(track: HomeTrack): boolean {
  return track.action !== "DELETE" && !!track.id && !!track.modelId;
}
