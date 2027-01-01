import initialRaka from "../../data/raka.json" with { type: "json" };
import initialRows from "../../data/rows.json" with { type: "json" };

const setStatus = (message, isError = false) => {
    const status = document.getElementById("status");
    status.textContent = message;
    status.classList.toggle("text-danger", isError);
};

const loadMonaco = () => new Promise((resolve, reject) => {
    window.require(["vs/editor/editor.main"], () => resolve(window.monaco), reject);
});

const parseInputs = (rakaEditor, rowsEditor) => {
    const raka = JSON.parse(rakaEditor.getValue());
    const rows = JSON.parse(rowsEditor.getValue());
    if (!raka || typeof raka !== "object" || Array.isArray(raka) ||
        !Array.isArray(raka.schema?.fields) || raka.schema.fields.length === 0) {
        throw new Error("Raka must be an object with a non-empty schema.fields array.");
    }
    if (raka.schema.fields.some((field) => !field || typeof field.name !== "string" || !field.name.trim())) {
        throw new Error('Each Raka schema field needs a non-empty "name".');
    }
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
        throw new Error("Record data must be a JSON array of row objects.");
    }
    return { raka, rows };
};

const start = async () => {
    const renderButton = document.getElementById("renderButton");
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
        const rakaEditor = monaco.editor.create(document.getElementById("rakaEditor"), {
            ...editorOptions,
            value: JSON.stringify(initialRaka, null, 2)
        });
        const rowsEditor = monaco.editor.create(document.getElementById("rowsEditor"), {
            ...editorOptions,
            value: JSON.stringify(initialRows, null, 2)
        });

        renderButton.disabled = false;
        renderButton.addEventListener("click", () => {
            let inputs;
            try {
                inputs = parseInputs(rakaEditor, rowsEditor);
            } catch (error) {
                setStatus(error.message, true);
                return;
            }

            let channel;
            try {
                const channelId = `json-to-dom-table-monaco-${crypto.randomUUID()}`;
                channel = new BroadcastChannel(channelId);
                const pokaUrl = new URL("../poka/", window.location.href);
                pokaUrl.searchParams.set("channel", channelId);
                const poka = window.open(pokaUrl, "_blank");
                if (!poka) {
                    channel.close();
                    setStatus("The Poka window was blocked. Allow pop-ups and try again.", true);
                    return;
                }

                const timeout = window.setTimeout(() => {
                    channel.close();
                    setStatus("Poka did not respond. Keep both tabs on the same origin and try again.", true);
                }, 10000);
                channel.addEventListener("message", (event) => {
                    if (event.data?.type !== "poka-ready") return;
                    window.clearTimeout(timeout);
                    channel.postMessage({
                        type: "json-to-dom-table-render",
                        raka: inputs.raka,
                        rows: inputs.rows
                    });
                    setStatus(`Sent Raka and ${inputs.rows.length} records to Poka.`);
                    window.setTimeout(() => channel.close(), 15000);
                }, { once: true });
            } catch (error) {
                channel?.close();
                setStatus(`Unable to open Poka: ${error.message}`, true);
            }
        });

        setStatus("Ready — edit the schema or rows, then send them to Poka.");
    } catch (error) {
        setStatus(`Unable to initialize Monaco: ${error.message}`, true);
        console.error(error);
    }
};

start();
