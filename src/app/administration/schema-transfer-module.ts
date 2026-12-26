import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatDialogModule } from "@angular/material/dialog";

import { SchemaTransferRoutingModule } from "./schema-transfer-routing-module";
import { SharedModule } from "../shared/shared-module";
import { SchemaTransferPage } from "./schema-transfer-page/schema-transfer-page";
import { ExportRoutinesDialog } from "./export-routines-dialog/export-routines-dialog";

@NgModule({
  declarations: [SchemaTransferPage, ExportRoutinesDialog],
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    SchemaTransferRoutingModule,
    SharedModule,
  ],
})
export class SchemaTransferModule {}
