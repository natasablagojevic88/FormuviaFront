import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { TasksPage } from "./tasks-page/tasks-page";
import { TaskPage } from "./task-page/task-page";

// /task/list is the page of the menu; /task/{id} is one task, the address a notification can lead to
const routes: Routes = [
  { path: "list", component: TasksPage },
  { path: ":taskId", component: TaskPage },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TasksRoutingModule {}
