import { Component, Inject, OnInit, signal } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { SendRequest } from "../../services/send-request";
import { Translate } from "../../services/translate";
import { ApiRoute } from "../../shared/ApiRoute";
import { DatabaseColumn } from "../../shared/database-table";

export interface RabbitServerDialogData {
  id?: string;
  /** allColumns from the table response: translated names of every RabbitServerDTO field. */
  columns: DatabaseColumn[];
}

export interface RabbitServer {
  id?: string;
  name: string;
  host: string;
  port?: number;
  virtualHost: string;
  username: string;
  /** The server never sends a stored password back, so the field starts empty. */
  password?: string | null;
  /** true: the connection is encrypted. */
  useTls: boolean;
}

/** The usual port of RabbitMQ without and with TLS. */
export const PLAIN_PORT = 5672;
export const TLS_PORT = 5671;

@Component({
  selector: "app-rabbit-server-dialog",
  standalone: false,
  templateUrl: "./rabbit-server-dialog.html",
  styleUrl: "./rabbit-server-dialog.css",
})
export class RabbitServerDialog implements OnInit {
  server: RabbitServer = { name: "", host: "", port: PLAIN_PORT, virtualHost: "/", username: "", useTls: false };

  readonly loading = signal(false);
  readonly saving = signal(false);

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: RabbitServerDialogData,
    private dialogRef: MatDialogRef<RabbitServerDialog, RabbitServer | false>,
    private sendRequest: SendRequest,
    private translate: Translate
  ) {}

  label(fieldName: string): string {
    return this.data.columns.find((column) => column.fieldName === fieldName)?.description
      ?? this.translate.get("ui.rabbitServer." + fieldName);
  }

  get isNew(): boolean {
    return !this.data.id;
  }

  ngOnInit(): void {
    if (this.isNew) {
      return;
    }
    this.loading.set(true);
    this.sendRequest.get(ApiRoute.rabbitmqServerId(this.data.id!))
      .then((server: RabbitServer) => (this.server = { ...server, password: "" }))
      .finally(() => this.loading.set(false));
  }

  /** The usual port follows the switch; a port someone wrote in by hand stays as it is. */
  setTls(useTls: boolean): void {
    this.server.useTls = useTls;
    if (useTls && this.server.port === PLAIN_PORT) {
      this.server.port = TLS_PORT;
    } else if (!useTls && this.server.port === TLS_PORT) {
      this.server.port = PLAIN_PORT;
    }
  }

  canSave(): boolean {
    if (this.loading() || this.saving()) {
      return false;
    }
    const server = this.server;
    const filled = [server.name, server.host, server.virtualHost, server.username].every((value) => value?.trim())
      && !!server.port;
    return filled && (!this.isNew || !!server.password);
  }

  save(): void {
    if (!this.canSave()) {
      return;
    }
    this.saving.set(true);
    // an empty password goes as null: on a change the server then keeps the stored one
    this.sendRequest.post(ApiRoute.rabbitmqServer, { ...this.server, id: this.data.id, password: this.server.password || null })
      .then((saved: RabbitServer) => this.dialogRef.close(saved))
      .catch(() => this.saving.set(false));
  }

  close(): void {
    this.dialogRef.close(false);
  }
}
