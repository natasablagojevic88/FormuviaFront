import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { RabbitServerPage } from "./rabbit-server-page/rabbit-server-page";

const routes: Routes = [
  { path: "", component: RabbitServerPage },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RabbitServerRoutingModule {}
