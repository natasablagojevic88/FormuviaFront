import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { MatDialogModule } from "@angular/material/dialog";

import { TranslationRoutingModule } from "./translation-routing-module";
import { SharedModule } from "../shared/shared-module";
import { TranslationPage } from "./translation-page/translation-page";
import { TranslationDialog } from "./translation-dialog/translation-dialog";

@NgModule({
  declarations: [TranslationPage, TranslationDialog],
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    TranslationRoutingModule,
    SharedModule,
  ],
})
export class TranslationModule {}
