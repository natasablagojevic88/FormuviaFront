 export class ApiRoute{
    static readonly login='/api/login';
    /** The second step of signing in: the code that came by mail. */
    static readonly loginCode='/api/login/code';
    static readonly logout='/api/login/logout';
    static readonly session='/api/session';
    static readonly changePassword='/api/session/change-password';
    /** What the start page shows: the latest tasks, jobs and changes of the current user, in one call. */
    static readonly home='/api/home';
    static readonly appuser='/api/appuser';
    static readonly appuserTable='/api/appuser/table';
    static readonly appuserAllRoles='/api/appuser/all-roles';
    static readonly role='/api/role';
    static readonly roleTable='/api/role/table';
    static readonly exportTable='/api/export-table';
    static readonly fileUpload='/api/file-upload';
    /** The settings of the whole application: one record, read with GET and saved with POST. */
    static readonly systemConfiguration='/api/system-configuration';

    static appuserId(id: string): string {
        return `/api/appuser/${id}`;
    }

    static roleId(id: string): string {
        return `/api/role/${id}`;
    }

    /** Mail servers the application sends through: insert when the id is empty, otherwise update. */
    static readonly smtp='/api/smtp';
    static readonly smtpTable='/api/smtp/table';

    static smtpId(id: string): string {
        return `/api/smtp/${id}`;
    }

    /** Sends one mail through that server, to see whether it works. */
    static smtpTestMail(smtpId: string): string {
        return `/api/smtp/test-mail/${smtpId}`;
    }

    /** RabbitMQ servers the application connects to: insert when the id is empty, otherwise update. */
    static readonly rabbitmqServer='/api/rabbitmq-server';
    static readonly rabbitmqServerTable='/api/rabbitmq-server/table';

    static rabbitmqServerId(id: string): string {
        return `/api/rabbitmq-server/${id}`;
    }

    /** Whether the connection the application holds to that server works. */
    static rabbitmqServerCheckConnection(id: string): string {
        return `/api/rabbitmq-server/check-connection/${id}`;
    }

    /** Translations kept in the database: insert when the id is empty, otherwise update. */
    static readonly translation='/api/translation';
    static readonly translationTable='/api/translation/table';

    /** One translation (GET, DELETE). */
    static translationId(id: string): string {
        return `/api/translation/${id}`;
    }

    /** Groups of users for the steps of processes: insert when the id is empty, otherwise update. */
    static readonly bpmGroup='/api/bpm-group';
    static readonly bpmGroupTable='/api/bpm-group/table';
    /** Every user, to choose the members of a new group from (on edit they come with the group). */
    static readonly bpmGroupAllUsers='/api/bpm-group/all-users';

    static bpmGroupId(id: string): string {
        return `/api/bpm-group/${id}`;
    }

    static readonly model='/api/model';
    static readonly modelTree='/api/model/tree';

    /** Records offered by the fields of one table: those linked to a codebook and those with a query of their own. */
    static modelListOfValues(modelId: string): string {
        return `/api/model/list-of-values/${modelId}`;
    }

    /** Procedure of the database behind a table: insert when the id is empty, otherwise update. */
    static readonly modelProcedure='/api/model/procedure';

    static modelProcedureId(id: string): string {
        return `/api/model/procedure/${id}`;
    }

    /** Trigger of the database on a table: insert when the id is empty, otherwise update. */
    static readonly modelTrigger='/api/model/trigger';

    static modelTriggerId(id: string): string {
        return `/api/model/trigger/${id}`;
    }

    /** Report of a table: insert when the id is empty, otherwise update. */
    static readonly modelJasper='/api/model/jasper';

    static modelJasperId(id: string): string {
        return `/api/model/jasper/${id}`;
    }

    static readonly modelColumn='/api/model-column';

    static modelColumnList(modelId: string): string {
        return `/api/model-column/list/${modelId}`;
    }

    static modelColumnId(id: string): string {
        return `/api/model-column/${id}`;
    }

    static readonly modelColumnCondition='/api/model-column/condition';

    static modelColumnConditionId(id: string): string {
        return `/api/model-column/condition/${id}`;
    }

    static modelPreviewTable(modelId: string): string {
        return `/api/preview/model/${modelId}`;
    }

    /** Table of a child model: only the rows that belong to a row of the parent table. */
    static modelPreviewTableWithParent(modelId: string, parentId: string): string {
        return `/api/preview/model/${modelId}/${parentId}`;
    }

    /** Sums of the number columns of the table, for the filters the list is showing. */
    static modelPreviewTableTotal(modelId: string): string {
        return `/api/preview/model/${modelId}/total`;
    }

    /** Sums of a child model table, for the rows of one row of the parent table. */
    static modelPreviewTableWithParentTotal(modelId: string, parentId: string): string {
        return `/api/preview/model/${modelId}/${parentId}/total`;
    }

    /** Form for a new record. */
    static modelPreviewForm(modelId: string): string {
        return `/api/preview/form/${modelId}`;
    }

    /** Form of an existing record (edit). */
    static modelPreviewFormWithId(modelId: string, id: string): string {
        return `/api/preview/form/${modelId}/${id}`;
    }

    /** Form for a new record in a subtable: an empty form with the link to the parent row. */
    /** The record of a codebook, reached from a table that points at it; that table says who may read it. */
    static modelPreviewFormFromTable(currentModelId: string, modelId: string, id: string): string {
        return `/api/preview/table/form/${currentModelId}/${modelId}/${id}`;
    }

    static modelPreviewFormWithParent(modelId: string, parent: string): string {
        return `/api/preview/form/${modelId}/parent/${parent}`;
    }

    /** History of a record of a model table (it has no className like the built-in tables). */
    /** One row of a model table; read when coming back from a subtable, so the page is not loaded again. */
    static modelPreviewRow(modelId: string, id: string): string {
        return `/api/preview/row/${modelId}/${id}`;
    }

    static modelPreviewHistory(modelId: string, id: string): string {
        return `/api/preview/history/${modelId}/${id}`;
    }

    /** Processes started on a record of a model table, running or finished. */
    static modelProcessList(modelId: string, id: string): string {
        return `/api/model/process/list/${modelId}/${id}`;
    }

    /** One process run with the steps it went through. */
    static modelProcessPreview(processId: string): string {
        return `/api/model/process/list/${processId}`;
    }

    /** Deleting a record of a model table; the rows of its subtables go with it (cascade). */
    static modelPreviewDelete(modelId: string, id: string): string {
        return `/api/preview/delete/${modelId}/${id}`;
    }

    /** Excel template for entering data into a model table. */
    static modelPreviewTemplate(modelId: string): string {
        return `/api/preview/template/download/${modelId}`;
    }

    /** Import of a filled-in template; the file is sent beforehand through the file upload. */
    static modelPreviewImport(modelId: string, fileId: string): string {
        return `/api/preview/template/upload/${modelId}/${fileId}`;
    }

    /** Import into a subtable: every row of the file belongs to the given row of the parent table. */
    static modelPreviewImportWithParent(modelId: string, fileId: string, parentId: string): string {
        return `/api/preview/template/upload/${modelId}/${fileId}/${parentId}`;
    }

    /** Versions of the file stored in one column of a record, newest first. */
    static modelPreviewFileVersions(modelId: string, id: string, columnName: string): string {
        return `/api/preview/download/${modelId}/${id}/${columnName}/version`;
    }

    /** One version of the file stored in a column of a record. */
    static modelPreviewFileVersion(modelId: string, id: string, columnName: string, versionId: string): string {
        return `/api/preview/download/${modelId}/${id}/${columnName}/version/${versionId}`;
    }

    /** The file stored in one column of a record of a model table. */
    static modelPreviewDownload(modelId: string, id: string, columnName: string): string {
        return `/api/preview/download/${modelId}/${id}/${columnName}`;
    }

    /** Saving a record of a model table (insert when the id is empty, otherwise update). */
    static modelPreviewUpdate(modelId: string): string {
        return `/api/preview/update/${modelId}`;
    }

    /**
     * The record as it is filled in at that moment goes to the function the design put on that field,
     * and comes back with the values the database worked out.
     */
    static modelPreviewChange(modelId: string, columnName: string): string {
        return `/api/preview/change/${modelId}/${columnName}`;
    }

    /** Runs a procedure of the table over one record; the answer is that record as it stands after it. */
    static modelPreviewExecuteProcedure(procedureId: string, id: string): string {
        return `/api/preview/execute-procedure/${procedureId}/${id}`;
    }

    /** Report of a table made over one record; the answer is the PDF. */
    static modelJasperPrint(modelJasperId: string, id: string): string {
        return `/api/preview/jasper/${modelJasperId}/${id}`;
    }

    /** Routines of the database by kind (FUNCTION, PROCEDURE), whatever data type they return. */
    static databaseRoutines(functionType: string): string {
        return `/api/function/${functionType}`;
    }

    /** Routines of the database, by kind (FUNCTION, PROCEDURE) and by the data type they return. */
    static databaseFunctions(functionType: string, dataType: string): string {
        return `/api/function/${functionType}/${dataType}`;
    }

    /** Groups the reports are sorted into; the role of the group says who may read them. */
    static readonly reportGroup='/api/report-group';
    static readonly reportGroupTable='/api/report-group/table';

    static reportGroupId(id: string): string {
        return `/api/report-group/${id}`;
    }

    /** Reports of one group; the group is in the path, so a report of another group never comes back. */
    static reportTable(reportGroupId: string): string {
        return `/api/report/table/${reportGroupId}`;
    }

    /** Report of a group: insert when the id is empty, otherwise update. */
    static readonly report='/api/report';

    static reportId(id: string): string {
        return `/api/report/${id}`;
    }

    /** Parameters of one report; the report is in the path, so a parameter of another report never comes back. */
    static reportParameterTable(reportId: string): string {
        return `/api/report/parameter/table/${reportId}`;
    }

    /** Parameter of a report: insert when the id is empty, otherwise update. */
    static readonly reportParameter='/api/report/parameter';

    static reportParameterId(id: string): string {
        return `/api/report/parameter/${id}`;
    }

    /** Jobs of one report: the report is in the path, so a job of another report never comes back. */
    static reportJobTable(reportId: string): string {
        return `/api/report/job/table/${reportId}`;
    }

    /** Job of a report: insert when the id is empty, otherwise update. */
    static readonly reportJob='/api/report/job';

    /** Deletes a job by its id, whether it belongs to a report or imports into a table. */
    static reportJobId(id: string): string {
        return `/api/report/job/${id}`;
    }

    /** Import jobs of one table: the table is in the path, so a job of another table never comes back. */
    static modelJobTable(modelId: string): string {
        return `/api/model/job/table/${modelId}`;
    }

    /** Import job of a table: insert when the id is empty, otherwise update. */
    static readonly modelJob='/api/model/job';

    /** RabbitMQ links of one table: the table is in the path, so a link of another table never comes back. */
    static modelRabbitmqList(modelId: string): string {
        return `/api/model/rabbitmq/list/${modelId}`;
    }

    /** RabbitMQ link of a table: insert when the id is empty, otherwise update. */
    static readonly modelRabbitmq='/api/model/rabbitmq';

    /** One RabbitMQ link of a table (GET, DELETE). */
    static modelRabbitmqId(id: string): string {
        return `/api/model/rabbitmq/${id}`;
    }

    /** Processes (BPM) of one table, without their steps. */
    static bpmModelTable(modelId: string): string {
        return `/api/bpm-model/${modelId}/table`;
    }

    /** Process with its whole tree of steps: insert when the id is empty, otherwise update. */
    static readonly bpmModel='/api/bpm-model';
    /** Every process user group, to give a task or a notification to. */
    static readonly bpmModelAllGroups='/api/bpm-model/all-groups';

    /** Starts a process on one record of its table. */
    static bpmProcessExecute(processModelId: string, dataId: string): string {
        return `/api/bpm-process-execute/${processModelId}/${dataId}`;
    }

    /** Every active task of the current user, and of the user's groups while nobody has taken it; no paging. */
    static readonly bpmProcessListTask='/api/bpm-process-execute/list-task';

    /** The task with the form of its record; only the change columns of the step can be edited. */
    static bpmProcessShowTask(taskId: string): string {
        return `/api/bpm-process-execute/show-task/${taskId}`;
    }

    /** Takes a task of a group: from then on it belongs to the current user alone. */
    static bpmProcessTakeTask(taskId: string): string {
        return `/api/bpm-process-execute/take-task/${taskId}`;
    }

    /** Gives a taken task back to its group. */
    static bpmProcessReturnTask(taskId: string): string {
        return `/api/bpm-process-execute/return-task/${taskId}`;
    }

    /** Decides a task: ACCEPT or REJECT stores the change columns and goes on, FORWARD gives it to another user. */
    static bpmProcessAnswerTask(taskId: string): string {
        return `/api/bpm-process-execute/answer/${taskId}`;
    }

    /** Active users a task can be forwarded to (ComboboxDTO), without the current one. */
    static readonly bpmProcessAllUsers='/api/bpm-process-execute/all-users';

    /** A file of the record of a task, by the code of its column; it does not need the view role of the table. */
    static bpmProcessDownloadFile(taskId: string, columnName: string): string {
        return `/api/bpm-process-execute/download-file/${taskId}/${columnName}`;
    }

    /** One process with all its steps; DELETE removes it with them. */
    static bpmModelId(id: string): string {
        return `/api/bpm-model/${id}`;
    }

    /** Order to offer for a new parameter: one more than the largest one already entered. */
    static reportParameterOrderNumber(reportId: string): string {
        return `/api/report/parameter/next-order-number/${reportId}`;
    }

    /** What a report asks for before it runs: its name, its kind and its parameters with their defaults and lists. */
    static reportPreview(reportId: string): string {
        return `/api/report/preview/${reportId}`;
    }

    /** Rows a report of the SELECT kind gives back for the values entered into its parameters; no paging. */
    static reportPreviewTable(reportId: string): string {
        return `/api/report/preview/${reportId}/table`;
    }

    /** The same rows as an Excel file. */
    static reportPreviewExcel(reportId: string): string {
        return `/api/report/preview/${reportId}/excel`;
    }

    /** Runs a report that works over the data (CALL, UPDATE, INSERT, DELETE); it gives nothing back. */
    static reportPreviewExecute(reportId: string): string {
        return `/api/report/preview/${reportId}/execute`;
    }

    /** Runs a report of the Jasper kind and gives the document back as a PDF. */
    static reportPreviewJasper(reportId: string): string {
        return `/api/report/preview/${reportId}/jasper`;
    }

    /** Runs a report of the JSON kind and gives back the JSON its query made, as it came. */
    static reportPreviewJson(reportId: string): string {
        return `/api/report/preview/${reportId}/json`;
    }

    static modelId(id: string): string {
        return `/api/model/${id}`;
    }

    /** Every job of the scheduler this user may see; they all come at once, so there is no paging. */
    static readonly jobList='/api/job/list';

    /** One job of the scheduler, with the state of its last run. */
    static jobId(id: string): string {
        return `/api/job/${id}`;
    }

    /** Runs the job once, now; its timetable stays as it is. */
    static jobExecute(id: string): string {
        return `/api/job/execute/${id}`;
    }

    /** The runs written down for one job, as a table; the server adds the filter by that job. */
    static jobLogs(id: string): string {
        return `/api/job/logs/${id}`;
    }

    /** All webhook keys of one job, as a plain list (GET, no paging). */
    static webhookListJobs(jobId: string): string {
        return `/api/webhook/list/jobs/${jobId}`;
    }

    /** A webhook key of a job: without an id a new key is made, with one its description is changed. */
    static readonly webhookJob='/api/webhook/job';

    /** All webhook keys of one process, as a plain list (GET, no paging). */
    static webhookListProcesses(processId: string): string {
        return `/api/webhook/list/processes/${processId}`;
    }

    /** A webhook key of a process: without an id a new key is made, with one its description is changed. */
    static readonly webhookProcess='/api/webhook/process';

    static webhookId(id: string): string {
        return `/api/webhook/${id}`;
    }

    /**
     * Address that runs the job from the outside. It is never called by this application but written
     * down for the user to copy, so WebhookDialog puts the address of the server in front of it.
     */
    static webhookExecute(id: string): string {
        return `/api/execute/webhook/${id}`;
    }

    /** All REST API keys of one report, as a plain list (GET, no paging). */
    static restApiListReports(reportId: string): string {
        return `/api/rest-api/list/reports/${reportId}`;
    }

    /** A REST API key of a JSON report: without an id a new key is made, with one its description and certificate are changed. */
    static readonly restApiReport='/api/rest-api/report';

    /** All REST API keys of one table, as a plain list (GET, no paging). */
    static restApiListModels(modelId: string): string {
        return `/api/rest-api/list/models/${modelId}`;
    }

    /** A REST API key of a table, with what it may do there (canInsert, canUpdate, canDelete). */
    static readonly restApiModel='/api/rest-api/model';

    static restApiId(id: string): string {
        return `/api/rest-api/${id}`;
    }

    /** Address another system reads a JSON report from, or adds (POST) and changes (PUT) a record of a table, with its key; written down for the user, never called from here. */
    static executeRestApi(id: string): string {
        return `/api/execute/rest-api/${id}`;
    }

    /** Address that deletes one record of a table with its key (DELETE); written down for the user, never called from here. */
    static executeRestApiRecord(id: string, dataId: string): string {
        return `/api/execute/rest-api/${id}/${dataId}`;
    }

    /** Address that starts a process from the outside on one record; written down for the user, like webhookExecute. */
    static webhookExecuteProcess(id: string, dataId: string): string {
        return `/api/execute/webhook/processes/${id}/${dataId}`;
    }

    static history(className: string, id: string): string {
        return `/api/history/${className}/${id}`;
    }

    /** How many notifications of the current user are unread; the server answers with a bare number. */
    static readonly notificationCount='/api/notification/count';

    /** Every unread notification of the current user, newest first, for the bell in the header. */
    static readonly notificationListUnseen='/api/notification/list/unseen';

    /** All notifications of the current user, as a table; the server adds the filter by the user. */
    static readonly notificationListAll='/api/notification/list/all';

    /** Marks one notification as read. */
    static notificationSeen(id: string): string {
        return `/api/notification/seen/${id}`;
    }

    /** Marks one notification as unread again. */
    static notificationUnseen(id: string): string {
        return `/api/notification/unseen/${id}`;
    }

    /** WebSocket of the notifications of one user; the server checks the id against the cookie. */
    static websocketNotification(appUserId: string): string {
        return `/api/websocket/notification/${appUserId}`;
    }

    /** What was built in the application, without the records, as one JSON file. */
    static readonly exportSchema='/api/export-schema';
    static readonly exportSchemaRoutines='/api/export-schema/routines';

    /** Builds everything from such a file, in a database where nothing was built yet; the file is uploaded first. */
    static importSchema(fileUploadId: string): string {
        return `/api/import-schema/${fileUploadId}`;
    }
}
