import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { ReportGroupsPage } from "./report-groups-page/report-groups-page";
import { ReportsPage } from "./reports-page/reports-page";

const routes: Routes = [
  { path: "", component: ReportGroupsPage },
  // the reports of one group, reached from the row menu of the groups list
  { path: ":groupId", component: ReportsPage },
  // the parameters and the jobs of a report open over this list, in dialogs, from the row menu
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportGroupsRoutingModule {}
