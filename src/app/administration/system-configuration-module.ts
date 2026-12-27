import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";

import { SystemConfigurationRoutingModule } from "./system-configuration-routing-module";
import { SharedModule } from "../shared/shared-module";
import { SystemConfigurationPage } from "./system-configuration-page/system-configuration-page";

@NgModule({
  declarations: [SystemConfigurationPage],
  imports: [
    CommonModule,
    FormsModule,
    SystemConfigurationRoutingModule,
    SharedModule,
  ],
})
export class SystemConfigurationModule {}
