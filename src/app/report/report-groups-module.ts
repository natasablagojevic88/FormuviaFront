import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatDialogModule } from "@angular/material/dialog";

import { ReportGroupsRoutingModule } from "./report-groups-routing-module";
import { SharedModule } from "../shared/shared-module";
import { ReportGroupsPage } from "./report-groups-page/report-groups-page";
import { ReportGroupDialog } from "./report-group-dialog/report-group-dialog";
import { ReportsPage } from "./reports-page/reports-page";
import { ReportDialog } from "./report-dialog/report-dialog";
import { ReportParametersDialog } from "./report-parameters-dialog/report-parameters-dialog";
import { ReportParameterDialog } from "./report-parameter-dialog/report-parameter-dialog";
import { ReportJobsDialog } from "./report-jobs-dialog/report-jobs-dialog";
import { ReportDialogsModule } from "./report-dialogs-module";

@NgModule({
  declarations: [
    ReportGroupsPage,
    ReportGroupDialog,
    ReportsPage,
    ReportDialog,
    ReportParametersDialog,
    ReportParameterDialog,
    ReportJobsDialog,
  ],
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    ReportGroupsRoutingModule,
    SharedModule,
    ReportDialogsModule,
  ],
})
export class ReportGroupsModule {}
