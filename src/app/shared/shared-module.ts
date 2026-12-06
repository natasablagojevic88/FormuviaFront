import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatDialogModule } from "@angular/material/dialog";
import { MatMenuModule } from "@angular/material/menu";
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSortModule } from "@angular/material/sort";
import { MatTableModule } from "@angular/material/table";
import { RouterModule } from "@angular/router";
import { TranslateModule } from "./translate-module";
import { FormControlsModule } from "./form-controls-module";
import { PageHeader } from "./page-header/page-header";
import { DataTable } from "./data-table/data-table";
import { HistoryPanel } from "./history-panel/history-panel";
import { ProcessPanel } from "./process-panel/process-panel";
import { ProcessRunDialog } from "./process-panel/process-run-dialog";
import { IconPickerDialog } from "./icon-picker-dialog/icon-picker-dialog";
import { IconSelect } from "./icon-select/icon-select";
import { FileField } from "./file-field/file-field";
import { PdfDialog } from "./pdf-dialog/pdf-dialog";
import { FileVersionsDialog } from "./file-versions-dialog/file-versions-dialog";
import { ConfirmDialog } from "./confirm-dialog/confirm-dialog";
import { CronPicker } from "./cron-picker/cron-picker";
import { AdvancedSearchDialog } from "./advanced-search-dialog/advanced-search-dialog";
import { PageGuide } from "./page-guide/page-guide";
import { ListDialog } from "./list-dialog/list-dialog";
import { JsonViewer } from "./json-viewer/json-viewer";

@NgModule({
  declarations: [PageHeader, DataTable, ConfirmDialog, AdvancedSearchDialog, HistoryPanel, ProcessPanel, ProcessRunDialog, IconPickerDialog, IconSelect, FileField, PdfDialog, FileVersionsDialog, CronPicker, PageGuide, ListDialog, JsonViewer],
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatMenuModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSortModule,
    MatTableModule,
    RouterModule,
    TranslateModule,
    FormControlsModule,
  ],
  exports : [
    TranslateModule,
    FormControlsModule,
    PageHeader,
    DataTable,
    ConfirmDialog,
    IconSelect,
    FileField,
    PdfDialog,
    FileVersionsDialog,
    HistoryPanel,
    ProcessPanel,
    CronPicker,
    PageGuide,
    ListDialog,
    JsonViewer
  ]
})
export class SharedModule {}
