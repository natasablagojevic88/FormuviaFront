import { Component, Inject, OnInit, signal } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { DatabaseColumn } from "../../shared/database-table";
import { SelectOption } from "../../shared/search-select/search-select";

/** A link between a table and a queue on a RabbitMQ server (ModelRabbitDTO). */
export interface ModelRabbitLink {
  id?: string;
  rabbitServerId: string | null;
  rabbitServerName?: string;
  modelId: string;
  modelName?: string;
  description: string | null;
  queue: string;
  exchange: string;
  route: string;
  canInsert: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  /** Off: Formuvia does not read the queue, messages wait in it. */
  active: boolean;
}

export interface ModelRabbitLinkDialogData {
  modelId: string;
  /** allColumns from the list: translated names of every ModelRabbitDTO field. */
  columns: DatabaseColumn[];
  /** The row of the list when a saved link is changed. */
  link?: ModelRabbitLink;
}

/** What a message may do with the records of the table, in the order shown. */
export const PERMISSIONS = ["canInsert", "canUpdate", "canDelete"] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** RabbitMQ servers offered in the list; there are only a few. */
const SERVER_PAGE_SIZE = 200;

/**
 * Form of one link. The server, queue, exchange and routing key are given only for a new link: the
 * server keeps the stored ones on a change, because the queue and exchange are already made on RabbitMQ
 * under them. A new queue means a new link.
 */
@Component({
  selector: "app-model-rabbit-link-dialog",
  standalone: false,
  templateUrl: "./model-rabbit-link-dialog.html",
  styleUrl: "./model-rabbit-link-dialog.css",
})
export class ModelRabbitLinkDialog implements OnInit {
  link: ModelRabbitLink;
  readonly permissions = PERMISSIONS;
  readonly servers = signal<SelectOption[]>([]);
  readonly saving = signal(false);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ModelRabbitLinkDialogData,
    private dialogRef: MatDialogRef<ModelRabbitLinkDialog, ModelRabbitLink | false>,
    private sendRequest: SendRequest,
    private translate: Translate
  ) {
    this.link = data.link
      ? { ...data.link }
      : {
          rabbitServerId: null, modelId: data.modelId, description: null, queue: "", exchange: "", route: "",
          canInsert: true, canUpdate: false, canDelete: false, active: true,
        };
  }

  get isNew(): boolean {
    return !this.link.id;
  }

  label(fieldName: string): string {
    return this.data.columns.find((column) => column.fieldName === fieldName)?.description
      ?? fieldName;
  }

  ngOnInit(): void {
    if (!this.isNew) {
      // a saved link shows its server by name only, it cannot be changed
      this.servers.set([{ value: this.link.rabbitServerId ?? "", label: this.link.rabbitServerName ?? "" }]);
      return;
    }
    this.sendRequest.post(ApiRoute.rabbitmqServerTable, { pageIndex: 0, pageSize: SERVER_PAGE_SIZE, filters: [], orders: [] })
      .then((table: { list?: { id: string; name: string }[] }) =>
        this.servers.set((table?.list ?? []).map((server) => ({ value: server.id, label: server.name }))));
  }

  /** A link that lets a message do nothing would only fill the queue. */
  isLastPermission(permission: Permission): boolean {
    return this.link[permission] && PERMISSIONS.filter((other) => this.link[other]).length === 1;
  }

  canSave(): boolean {
    const link = this.link;
    return !this.saving()
      && !!link.rabbitServerId
      && [link.queue, link.exchange, link.route].every((value) => !!value?.trim())
      && PERMISSIONS.some((permission) => link[permission]);
  }

  save(): void {
    if (!this.canSave()) {
      return;
    }
    this.saving.set(true);
    const link = this.link;
    const body = {
      id: link.id ?? null,
      rabbitServerId: link.rabbitServerId,
      modelId: this.data.modelId,
      description: link.description?.trim() || null,
      queue: link.queue.trim(),
      exchange: link.exchange.trim(),
      route: link.route.trim(),
      canInsert: link.canInsert,
      canUpdate: link.canUpdate,
      canDelete: link.canDelete,
      active: link.active,
    };
    this.sendRequest.post(ApiRoute.modelRabbitmq, body)
      .then((saved: ModelRabbitLink) => this.dialogRef.close(saved))
      .catch(() => this.saving.set(false));
  }

  close(): void {
    this.dialogRef.close(false);
  }
}
