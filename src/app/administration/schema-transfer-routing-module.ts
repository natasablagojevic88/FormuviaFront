import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { SchemaTransferPage } from "./schema-transfer-page/schema-transfer-page";

const routes: Routes = [
  { path: "", component: SchemaTransferPage },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SchemaTransferRoutingModule {}
