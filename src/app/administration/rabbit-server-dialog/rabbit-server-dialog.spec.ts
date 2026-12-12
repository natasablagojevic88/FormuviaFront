import { vi } from "vitest";

import { PLAIN_PORT, RabbitServerDialog, RabbitServerDialogData, TLS_PORT } from "./rabbit-server-dialog";
import { ApiRoute } from "../../shared/ApiRoute";

const STORED = {
  id: "r1", name: "Local", host: "localhost", port: PLAIN_PORT, virtualHost: "/", username: "formuvia",
  password: null, useTls: false,
};

/** The dialog with the server answered here; nothing leaves the test. */
function open(data: RabbitServerDialogData) {
  const get = vi.fn(() => Promise.resolve({ ...STORED }));
  const post = vi.fn((_url: string, body: object) => Promise.resolve({ id: "r1", ...body }));
  const close = vi.fn();
  const dialog = new RabbitServerDialog(data, { close } as never, { get, post } as never, { get: (key: string) => key } as never);
  dialog.ngOnInit();
  return { dialog, get, post, close };
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe("the form of a RabbitMQ server", () => {
  it("a new server starts on the usual port and the default virtual host, and needs a password", () => {
    const { dialog } = open({ columns: [] });
    expect(dialog.server.port).toBe(PLAIN_PORT);
    expect(dialog.server.virtualHost).toBe("/");
    Object.assign(dialog.server, { name: "Local", host: "localhost", username: "formuvia" });
    expect(dialog.canSave()).toBe(false);
    dialog.server.password = "secret";
    expect(dialog.canSave()).toBe(true);
  });

  it("the usual port follows the encrypted connection, a port written in by hand stays", () => {
    const { dialog } = open({ columns: [] });
    dialog.setTls(true);
    expect(dialog.server.port).toBe(TLS_PORT);
    dialog.setTls(false);
    expect(dialog.server.port).toBe(PLAIN_PORT);
    dialog.server.port = 15000;
    dialog.setTls(true);
    expect(dialog.server.port).toBe(15000);
  });

  it("a change without a new password sends none, so the stored one stays", async () => {
    const { dialog, get, post, close } = open({ id: "r1", columns: [] });
    await flush();
    expect(get).toHaveBeenCalledWith(ApiRoute.rabbitmqServerId("r1"));
    expect(dialog.canSave()).toBe(true);
    dialog.server.host = "rabbitmq.example.com";
    dialog.save();
    await flush();
    expect(post).toHaveBeenCalledWith(ApiRoute.rabbitmqServer, { ...STORED, host: "rabbitmq.example.com", password: null });
    expect(close).toHaveBeenCalled();
  });
});
