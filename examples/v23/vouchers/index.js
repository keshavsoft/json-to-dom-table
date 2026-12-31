import { Table } from "../../../docs/dist/v23/min.js";
import datapackage from "./datapackage.json" with { type: "json" };
import data from "./data.json" with { type: "json" };

const raka = datapackage.resources.find((item) => item.name === "vouchers");

const table = new Table({
  data,
  raka,
  options: {
    options: {
      showEditButton: true,
      showDeleteButton: true
    }
  },
  actions: {
    onEdit: ({ id, record }) => {
      alert(`Edit voucher ${id}: ${record?.voucherNumber ?? ""}`);
    },
    onDelete: ({ id }) => confirm(`Delete voucher ${id}?`)
  }
});

table.render({
  targetContainerId: "table-container",
  type: "simple"
});
