import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  {
    path: 'users',
    loadChildren: () => import('./administration/administration-module').then(m => m.AdministrationModule)
  },
  {
    path: 'model',
    loadChildren: () => import('./model/model-module').then(m => m.ModelModule)
  },
  {
    path: 'table',
    loadChildren: () => import('./table-page/table-page-module').then(m => m.TablePageModule)
  },
  {
    // the path is the same as in the menu from the server (MenuDTO.url of a model table)
    path: 'preview/model',
    loadChildren: () => import('./model-preview/model-preview-module').then(m => m.ModelPreviewModule)
  },
  {
    // the path is the same as in the menu from the server (MenuDTO.url of one report)
    path: 'report/preview',
    loadChildren: () => import('./report-preview/report-preview-module').then(m => m.ReportPreviewModule)
  },
  {
    // the path is the same as in the menu from the server (MenuDTO.url of the reports)
    path: 'report-group',
    loadChildren: () => import('./report/report-groups-module').then(m => m.ReportGroupsModule)
  },
  {
    // the path is the same as in the menu from the server (menu.xml: /task/list); a task opens at /task/{id}
    path: 'task',
    loadChildren: () => import('./task/tasks-module').then(m => m.TasksModule)
  },
  {
    // the path is the same as in the menu from the server (menu.xml: /job/list)
    path: 'job',
    loadChildren: () => import('./job/jobs-module').then(m => m.JobsModule)
  },
  {
    // the path is the same as in the menu from the server (menu.xml: /notification)
    path: 'notification',
    loadChildren: () => import('./notification/notifications-module').then(m => m.NotificationsModule)
  },
  {
    path: 'roles',
    loadChildren: () => import('./administration/roles-module').then(m => m.RolesModule)
  },
  {
    path: 'bpm-group',
    loadChildren: () => import('./administration/bpm-groups-module').then(m => m.BpmGroupsModule)
  },
  {
    path: 'smtp',
    loadChildren: () => import('./administration/smtp-module').then(m => m.SmtpModule)
  },
  {
    path: 'rabbitmq-server',
    loadChildren: () => import('./administration/rabbit-server-module').then(m => m.RabbitServerModule)
  },
  {
    path: 'translation',
    loadChildren: () => import('./administration/translation-module').then(m => m.TranslationModule)
  },
  {
    path: 'system-configuration',
    loadChildren: () => import('./administration/system-configuration-module').then(m => m.SystemConfigurationModule)
  },
  {
    path: 'schema-transfer',
    loadChildren: () => import('./administration/schema-transfer-module').then(m => m.SchemaTransferModule)
  },
  {
    path: '',
    loadChildren: () => import('./main-pages/main-pages-module').then(m => m.MainPagesModule)
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { useHash: true })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
