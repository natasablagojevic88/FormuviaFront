import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";

import { TasksRoutingModule } from "./tasks-routing-module";
import { SharedModule } from "../shared/shared-module";
import { TasksPage } from "./tasks-page/tasks-page";
import { TaskPage } from "./task-page/task-page";

@NgModule({
  declarations: [TasksPage, TaskPage],
  imports: [CommonModule, FormsModule, TasksRoutingModule, SharedModule],
})
export class TasksModule {}
