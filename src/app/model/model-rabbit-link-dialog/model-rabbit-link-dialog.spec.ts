import { vi } from "vitest";

import { ModelRabbitLink, ModelRabbitLinkDialog, ModelRabbitLinkDialogData } from "./model-rabbit-link-dialog";
import { ApiRoute } from "../../shared/ApiRoute";

const SAVED: ModelRabbitLink = {
  id: "l1", rabbitServerId: "q1", rabbitServerName: "Local", modelId: "m1", modelName: "Invoices",
  description: "From accounting", queue: "formuvia.invoice", exchange: "formuvia.invoice", route: "invoice",
  canInsert: true, canUpdate: false, canDelete: false, active: true,
};

/** The dialog with the server answered here; nothing leaves the test. */
function open(data: ModelRabbitLinkDialogData) {
  const post = vi.fn((url: string, body: object) => Promise.resolve(
    url === ApiRoute.rabbitmqServerTable ? { list: [{ id: "q1", name: "Local" }] } : { id: "l1", ...body }));
  const close = vi.fn();
  const dialog = new ModelRabbitLinkDialog(data, { close } as never, { post } as never, { get: (key: string) => key } as never);
  dialog.ngOnInit();
  return { dialog, post, close };
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe("the form of a RabbitMQ link of a table", () => {
  it("a new link offers the servers and needs the server, queue, exchange and routing key", async () => {
    const { dialog } = open({ modelId: "m1", columns: [] });
    await flush();
    expect(dialog.servers()).toEqual([{ value: "q1", label: "Local" }]);
    expect(dialog.link.canInsert).toBe(true);
    Object.assign(dialog.link, { rabbitServerId: "q1", queue: "formuvia.invoice", exchange: "formuvia.invoice" });
    expect(dialog.canSave()).toBe(false);
    dialog.link.route = "  ";
    expect(dialog.canSave()).toBe(false);
    dialog.link.route = "invoice";
    expect(dialog.canSave()).toBe(true);
  });

  it("the last permission that is on cannot be turned off", () => {
    const { dialog } = open({ modelId: "m1", columns: [] });
    expect(dialog.isLastPermission("canInsert")).toBe(true);
    dialog.link.canDelete = true;
    expect(dialog.isLastPermission("canInsert")).toBe(false);
    expect(dialog.isLastPermission("canUpdate")).toBe(false);
  });

  it("saves trimmed names and an empty description as null", async () => {
    const { dialog, post, close } = open({ modelId: "m1", columns: [] });
    Object.assign(dialog.link, { rabbitServerId: "q1", queue: " formuvia.invoice ", exchange: "formuvia.invoice", route: "invoice ", description: "  " });
    dialog.save();
    await flush();
    expect(post).toHaveBeenLastCalledWith(ApiRoute.modelRabbitmq, {
      id: null, rabbitServerId: "q1", modelId: "m1", description: null, queue: "formuvia.invoice",
      exchange: "formuvia.invoice", route: "invoice", canInsert: true, canUpdate: false, canDelete: false, active: true,
    });
    expect(close).toHaveBeenCalled();
  });

  it("a saved link shows its server without asking for the list and keeps its id", async () => {
    const { dialog, post } = open({ modelId: "m1", columns: [], link: SAVED });
    expect(dialog.isNew).toBe(false);
    expect(dialog.servers()).toEqual([{ value: "q1", label: "Local" }]);
    expect(post).not.toHaveBeenCalled();
    dialog.link.canUpdate = true;
    dialog.save();
    await flush();
    expect(post).toHaveBeenCalledWith(ApiRoute.modelRabbitmq, expect.objectContaining({ id: "l1", canUpdate: true }));
  });

  it("a new link is active, and a link can be turned off", async () => {
    expect(open({ modelId: "m1", columns: [] }).dialog.link.active).toBe(true);
    const { dialog, post } = open({ modelId: "m1", columns: [], link: SAVED });
    dialog.link.active = false;
    dialog.save();
    await flush();
    expect(post).toHaveBeenCalledWith(ApiRoute.modelRabbitmq, expect.objectContaining({ id: "l1", active: false }));
  });
});
