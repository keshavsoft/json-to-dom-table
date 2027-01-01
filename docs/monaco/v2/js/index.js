import initialDataPackage from "../data/datapackage.json" with { type: "json" };
import initialVouchers from "../data/vouchers.json" with { type: "json" };
import initialVoucherLines from "../data/voucherLines.json" with { type: "json" };
import { Table, columnsFromRaka } from "../../../dist/v24/min.js?v=24.1.1";

const initialRowsByResource = {
    vouchers: initialVouchers,
    voucherLines: initialVoucherLines
};

const resourceSelect = document.getElementById("resourceSelect");
const renderButton = document.getElementById("renderButton");
const addRecordButton = document.getElementById("addRecordButton");
const resetButton = document.getElementById("resetButton");
const recordForm = document.getElementById("recordForm");
const formFields = document.getElementById("formFields");
const packageEditorHost = document.getElementById("packageEditor");
const rowsEditorHost = document.getElementById("rowsEditor");
const status = document.getElementById("status");
const tableContainer = document.getElementById("tableContainer");
const rowCount = document.getElementById("rowCount");
const actionStatus = document.getElementById("actionStatus");

let packageEditor;
let rowsEditor;
let activeResourceName = "";
let table = null;
let editingKey = null;
let packageChangeTimer = 0;
const rowsTextByResource = Object.fromEntries(
    Object.entries(initialRowsByResource).map(([name, rows]) => [name, JSON.stringify(rows, null, 2)])
);

const setStatus = (message, kind = "info") => {
    status.textContent = message;
    status.classList.toggle("text-danger", kind === "error");
    status.classList.toggle("text-success", kind === "success");
    status.classList.toggle("text-secondary", kind === "info");
};

const loadMonaco = () => new Promise((resolve, reject) => {
    window.require(["vs/editor/editor.main"], () => resolve(window.monaco), reject);
});

const readDataPackage = () => {
    const dataPackage = JSON.parse(packageEditor.getValue());
    if (!dataPackage || typeof dataPackage !== "object" || !Array.isArray(dataPackage.resources)) {
        throw new Error("Data Package must contain a resources array.");
    }
    if (dataPackage.resources.some((resource) =>
        !resource || typeof resource.name !== "string" || !Array.isArray(resource.schema?.fields))) {
        throw new Error("Every table resource needs a name and schema.fields array.");
    }
    return dataPackage;
};

const readRows = () => {
    const rows = JSON.parse(rowsEditor.getValue());
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
        throw new Error("Selected resource data must be an array of row objects.");
    }
    return rows;
};

const getPrimaryKeys = (resource) => {
    const value = resource?.schema?.primaryKey;
    return Array.isArray(value) ? value : value ? [value] : [];
};

const selectedResource = (dataPackage = readDataPackage()) => {
    const resource = dataPackage.resources.find((item) => item.name === resourceSelect.value);
    if (!resource) {
        throw new Error("Select a resource that exists in the Data Package.");
    }
    if (!resource.schema.fields.length) {
        throw new Error(`The "${resource.name}" resource has no schema fields.`);
    }
    return resource;
};

const saveActiveRowsText = () => {
    if (activeResourceName && rowsEditor) {
        rowsTextByResource[activeResourceName] = rowsEditor.getValue();
    }
};

const loadRowsForResource = (resourceName) => {
    activeResourceName = resourceName;
    const rowsText = rowsTextByResource[resourceName] ?? "[]";
    rowsEditor.setValue(rowsText);
    document.getElementById("rowsHeading").textContent = `${resourceName} records`;
    tableContainer.replaceChildren();
    rowCount.textContent = "Not rendered";
    actionStatus.textContent = "";
    hideRecordForm();
    try {
        updateResourceSummary();
    } catch (error) {
        setStatus(error.message, "error");
    }
};

const refreshResourceOptions = () => {
    let dataPackage;
    try {
        dataPackage = readDataPackage();
    } catch (error) {
        setStatus(`Data Package JSON: ${error.message}`, "error");
        return;
    }

    const previousName = resourceSelect.value || activeResourceName;
    const resources = dataPackage.resources;
    const options = resources.map((resource) => {
        const option = document.createElement("option");
        option.value = resource.name;
        option.textContent = `${resource.title || resource.name} (${resource.name})`;
        return option;
    });
    resourceSelect.replaceChildren(...options);

    if (resources.length === 0) {
        activeResourceName = "";
        renderButton.disabled = true;
        addRecordButton.disabled = true;
        resetButton.disabled = true;
        tableContainer.replaceChildren();
        rowCount.textContent = "No resources";
        setStatus("Add a table resource with schema.fields to continue.", "error");
        return;
    }

    const selectedName = resources.some((resource) => resource.name === previousName)
        ? previousName
        : resources[0].name;
    resourceSelect.value = selectedName;
    renderButton.disabled = false;
    resetButton.disabled = false;
    if (selectedName !== activeResourceName) {
        loadRowsForResource(selectedName);
    } else {
        try {
            updateResourceSummary(dataPackage);
        } catch (error) {
            setStatus(error.message, "error");
        }
    }
};

const appendChips = (container, values, className = "field-chip") => {
    container.replaceChildren(...values.map((value) => {
        const chip = document.createElement("span");
        chip.className = className;
        chip.textContent = value;
        return chip;
    }));
};

const updateResourceSummary = (dataPackage = readDataPackage()) => {
    const resource = selectedResource(dataPackage);
    const primaryKeys = getPrimaryKeys(resource);
    const derivedColumns = columnsFromRaka(resource);
    document.getElementById("contractName").textContent = resource.title || resource.name;
    document.getElementById("contractSummary").textContent = resource.description || "No resource description supplied.";
    document.getElementById("resourceType").textContent = `${resource.type || "table"} · Raka`;
    appendChips(
        document.getElementById("primaryKeys"),
        primaryKeys.length ? primaryKeys : ["No primary key specified"],
        "field-chip field-chip-primary"
    );

    const foreignKeyLabels = (Array.isArray(resource.schema.foreignKeys) ? resource.schema.foreignKeys : []).map((foreignKey) => {
        const localFields = (foreignKey.fields || []).join(", ");
        const reference = foreignKey.reference || {};
        return `${localFields} -> ${reference.resource || "?"}.${(reference.fields || []).join(", ")}`;
    });
    const foreignKeyContainer = document.getElementById("foreignKeys");
    if (foreignKeyLabels.length) {
        foreignKeyContainer.replaceChildren(...foreignKeyLabels.map((label) => {
            const line = document.createElement("div");
            line.className = "contract-value";
            line.textContent = label;
            return line;
        }));
    } else {
        foreignKeyContainer.textContent = "None";
    }

    appendChips(
        document.getElementById("derivedColumns"),
        derivedColumns.map((column) => `${column.label} · ${column.columnName}`)
    );
    return resource;
};

const setRows = (rows) => {
    const text = JSON.stringify(rows, null, 2);
    rowsTextByResource[activeResourceName] = text;
    rowsEditor.setValue(text);
};

const renderTable = () => {
    try {
        const dataPackage = readDataPackage();
        const resource = selectedResource(dataPackage);
        const rows = readRows();
        const derivedColumns = columnsFromRaka(resource);
        if (derivedColumns.length === 0) {
            throw new Error("Raka did not produce any visible columns. Add a non-primary-key field.");
        }

        updateResourceSummary(dataPackage);
        table = new Table({
            data: rows,
            raka: resource,
            options: {
                options: {
                    showEditButton: true,
                    showDeleteButton: true
                }
            },
            actions: {
                onEdit: ({ record }) => {
                    if (record) {
                        openRecordForm(resource, record);
                        actionStatus.textContent = `Editing ${record[getPrimaryKeys(resource)[0]] ?? "record"}.`;
                    }
                },
                onDelete: ({ record }) => {
                    const primaryKeys = getPrimaryKeys(resource);
                    if (!record || primaryKeys.length !== 1) {
                        setStatus("Delete requires a record with one primary key.", "error");
                        return false;
                    }
                    const currentRows = readRows();
                    const key = primaryKeys[0];
                    const remainingRows = currentRows.filter((row) => String(row[key]) !== String(record[key]));
                    if (remainingRows.length === currentRows.length) {
                        setStatus("The selected record was not found in the row data.", "error");
                        return false;
                    }
                    setRows(remainingRows);
                    hideRecordForm();
                    renderTable();
                    setStatus("Record deleted from the in-memory data.", "success");
                    return false;
                }
            }
        });

        const result = table.render({
            targetContainerId: "tableContainer",
            type: "simple"
        });
        if (result === null) {
            throw new Error("The V24 renderer did not mount into its target.");
        }
        addRecordButton.disabled = getPrimaryKeys(resource).length !== 1;
        rowCount.textContent = `${rows.length} ${rows.length === 1 ? "record" : "records"}`;
        setStatus(`Rendered ${resource.name} using its Raka resource from "${dataPackage.name || "Data Package"}".`, "success");
        document.getElementById("crudHelp").textContent =
            `Create, edit, or delete ${resource.name} rows. Changes are held in this page only; Reset sample restores the starting rows.`;
    } catch (error) {
        tableContainer.replaceChildren();
        rowCount.textContent = "Not rendered";
        setStatus(`Unable to render selected resource: ${error.message}`, "error");
    }
};

const createFieldControl = (field, value) => {
    const wrapper = document.createElement("div");
    wrapper.className = "col-md-6";
    const label = document.createElement("label");
    const input = document.createElement("input");
    const id = `record-field-${field.name}`;
    const typeMap = { date: "date", number: "number", integer: "number" };
    input.id = id;
    input.name = field.name;
    input.dataset.fieldName = field.name;
    input.type = typeMap[field.type] || "text";
    input.className = "form-control form-control-sm";
    input.value = value === undefined || value === null ? "" : String(value);
    input.required = field.constraints?.required === true;
    if (field.type === "integer") input.step = "1";
    if (field.type === "number") input.step = "any";
    if (Number.isInteger(field.constraints?.minLength)) input.minLength = field.constraints.minLength;
    if (Number.isInteger(field.constraints?.maxLength)) input.maxLength = field.constraints.maxLength;
    if (field.constraints?.minimum !== undefined) input.min = String(field.constraints.minimum);
    if (field.constraints?.maximum !== undefined) input.max = String(field.constraints.maximum);
    input.addEventListener("input", () => input.setCustomValidity(""));
    label.htmlFor = id;
    label.textContent = `${field.title || field.name}${input.required ? " *" : ""}`;
    wrapper.append(label, input);

    if (field.description) {
        const description = document.createElement("small");
        description.className = "field-description";
        description.textContent = field.description;
        wrapper.append(description);
    }
    return { wrapper, input };
};

function openRecordForm(resource, record = null) {
    const primaryKeys = new Set(getPrimaryKeys(resource));
    const fields = resource.schema.fields.filter((field) => !primaryKeys.has(field.name));
    if (fields.length === 0) {
        setStatus("This resource has no editable non-key fields.", "error");
        return;
    }

    editingKey = record
        ? Object.fromEntries([...primaryKeys].map((key) => [key, record[key]]))
        : null;
    document.getElementById("formTitle").textContent = record ? `Edit ${resource.name} record` : `Create ${resource.name} record`;
    formFields.replaceChildren(...fields.map((field) =>
        createFieldControl(field, record?.[field.name]).wrapper
    ));
    recordForm.classList.remove("d-none");
    recordForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
    formFields.querySelector("input")?.focus();
}

function hideRecordForm() {
    editingKey = null;
    recordForm.reset();
    recordForm.classList.add("d-none");
    formFields.replaceChildren();
}

const nextPrimaryKey = (field, resource, rows) => {
    if (field.type === "integer" || field.type === "number") {
        const numericValues = rows.map((row) => Number(row[field.name])).filter(Number.isFinite);
        return (numericValues.length ? Math.max(...numericValues) : 0) + 1;
    }

    const baseName = resource.name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    let sequence = rows.length + 1;
    let candidate = `${baseName}-${String(sequence).padStart(3, "0")}`;
    while (rows.some((row) => String(row[field.name]) === candidate)) {
        sequence += 1;
        candidate = `${baseName}-${String(sequence).padStart(3, "0")}`;
    }
    return candidate;
};

recordForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!recordForm.reportValidity()) return;

    try {
        const resource = selectedResource();
        const primaryKeys = getPrimaryKeys(resource);
        if (primaryKeys.length !== 1) {
            throw new Error("Create and update need exactly one primary-key field in this demo.");
        }

        const rows = readRows();
        const editableFields = resource.schema.fields.filter((field) => !primaryKeys.includes(field.name));
        const values = {};
        for (const field of editableFields) {
            const input = formFields.querySelector(`[data-field-name="${CSS.escape(field.name)}"]`);
            if (!input) continue;

            const rawValue = input.value.trim();
            if (field.constraints?.unique && rawValue) {
                const duplicate = rows.some((row) =>
                    String(row[field.name]) === rawValue &&
                    (!editingKey || String(row[primaryKeys[0]]) !== String(editingKey[primaryKeys[0]]))
                );
                input.setCustomValidity(duplicate ? `${field.title || field.name} must be unique.` : "");
                if (duplicate) {
                    input.reportValidity();
                    return;
                }
            }

            if ((field.type === "number" || field.type === "integer") && rawValue) {
                const numberValue = Number(rawValue);
                if (!Number.isFinite(numberValue) || (field.type === "integer" && !Number.isInteger(numberValue))) {
                    throw new Error(`${field.title || field.name} must be a valid ${field.type}.`);
                }
                values[field.name] = numberValue;
            } else {
                values[field.name] = rawValue;
            }
        }

        const key = primaryKeys[0];
        if (editingKey) {
            const rowIndex = rows.findIndex((row) => String(row[key]) === String(editingKey[key]));
            if (rowIndex < 0) throw new Error("The record being edited no longer exists.");
            rows[rowIndex] = { ...rows[rowIndex], ...values };
        } else {
            const keyField = resource.schema.fields.find((field) => field.name === key);
            rows.push({ [key]: nextPrimaryKey(keyField, resource, rows), ...values });
        }

        setRows(rows);
        const wasEditing = Boolean(editingKey);
        hideRecordForm();
        renderTable();
        setStatus(wasEditing ? "Record updated in the in-memory data." : "Record created in the in-memory data.", "success");
        actionStatus.textContent = "";
    } catch (error) {
        setStatus(`Unable to save record: ${error.message}`, "error");
    }
});

document.getElementById("cancelFormButton").addEventListener("click", hideRecordForm);
resourceSelect.addEventListener("change", () => {
    saveActiveRowsText();
    loadRowsForResource(resourceSelect.value);
});
renderButton.addEventListener("click", renderTable);
addRecordButton.addEventListener("click", () => {
    try {
        openRecordForm(selectedResource());
    } catch (error) {
        setStatus(error.message, "error");
    }
});
resetButton.addEventListener("click", () => {
    const initialRows = initialRowsByResource[activeResourceName] || [];
    setRows(structuredClone(initialRows));
    hideRecordForm();
    renderTable();
    setStatus("Sample rows restored. CRUD changes are still local to this page.", "success");
});

const start = async () => {
    try {
        const monaco = await loadMonaco();
        monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
            validate: true,
            allowComments: false,
            enableSchemaRequest: false
        });
        const editorOptions = {
            language: "json",
            theme: "vs",
            automaticLayout: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            formatOnPaste: true,
            formatOnType: true,
            tabSize: 2
        };
        packageEditor = monaco.editor.create(packageEditorHost, {
            ...editorOptions,
            value: JSON.stringify(initialDataPackage, null, 2)
        });
        rowsEditor = monaco.editor.create(rowsEditorHost, {
            ...editorOptions,
            value: "[]"
        });
        rowsEditor.onDidChangeModelContent(saveActiveRowsText);
        packageEditor.onDidChangeModelContent(() => {
            window.clearTimeout(packageChangeTimer);
            packageChangeTimer = window.setTimeout(refreshResourceOptions, 350);
        });

        renderButton.disabled = false;
        refreshResourceOptions();
        renderTable();
    } catch (error) {
        setStatus(`Unable to initialize the V2 workspace: ${error.message}`, "error");
        console.error(error);
    }
};

start();
