import registerGlobal from "./registerGlobal.js";
import { Table } from "./Table.js";
import { columnsFromRaka, normalizeRows } from "./adapters/raka.js";
import {
    createDefaultHandlers,
    hookSearch,
    hookTableClick,
    stampActionAttrs
} from "./events/index.js";

registerGlobal(Table);

export {
    Table,
    columnsFromRaka,
    normalizeRows,
    hookTableClick,
    stampActionAttrs,
    createDefaultHandlers,
    hookSearch
};
export default Table;
