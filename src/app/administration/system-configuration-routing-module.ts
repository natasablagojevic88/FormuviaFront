import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { SystemConfigurationPage } from "./system-configuration-page/system-configuration-page";

const routes: Routes = [
  { path: "", component: SystemConfigurationPage },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SystemConfigurationRoutingModule {}
