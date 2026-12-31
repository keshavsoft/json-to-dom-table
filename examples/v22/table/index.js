import datapackage from "./datapackage.json" with { type: "json" };
import data from "./data.json" with { type: "json" };

const start = async () => {
    try {
        const TableClass = window.ks?.jsonToDom?.table?.class?.Table;
        if (!TableClass) {
            console.error("Table class not found on window.ks");
            return;
        }

        const raka = datapackage.resources.find(entry => entry?.name === "items");

        // Table 1: Data & options in constructor; type & container in render()
        const table1 = new TableClass({
            data,
            raka,
            options: {
                search: {
                    showLabel: true,
                    showHelper: true,
                    showInput: true
                },
                options: {
                    showButton: true,
                    showEditButton: true,
                    showDeleteButton: true
                },
                serial: true
            },
            actions: {
                onEdit: ({ id }) => {
                    console.log("eeeeeeeeeeeeeee : ", id);
                },
                onDelete: async ({ id, table }) => {
                    console.log("ddddddddddeeeee : ", id, table);
                },
                onSave: async ({ presentRowAsObject }) => {
                    console.log("presentRowAsObject : ", presentRowAsObject);
                }
            }
        });

        table1.render({
            targetContainerId: "table-container-1",
            type: "withFooter"
        });
    } catch (err) {
        console.error("Error rendering v10 tables:", err);
    };
};

start().then();