import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatDialogModule } from "@angular/material/dialog";

import { RabbitServerRoutingModule } from "./rabbit-server-routing-module";
import { SharedModule } from "../shared/shared-module";
import { RabbitServerPage } from "./rabbit-server-page/rabbit-server-page";
import { RabbitServerDialog } from "./rabbit-server-dialog/rabbit-server-dialog";

@NgModule({
  declarations: [RabbitServerPage, RabbitServerDialog],
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    RabbitServerRoutingModule,
    SharedModule,
  ],
})
export class RabbitServerModule {}
