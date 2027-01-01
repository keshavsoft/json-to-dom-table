const onSaveFunc1 = (inCurrentControl) => {
    const localClosest = inCurrentControl.closest("tr");
    const localInputs = localClosest.querySelectorAll("input");

    console.log("localClosest :", localClosest);

};

const onSaveFunc = (inCurrentControl) => {
    const localClosest = inCurrentControl.closest("tr");
    const localInputs = localClosest.querySelectorAll("input");

    const inputsObject = Object.fromEntries(
        [...localInputs].map((input) => [input.name || input.id, input.value])
    );

    console.log("inputsObject :", inputsObject);
    return inputsObject;
};


export function hookTableClick(table, handlers = {}, actions = {}) {
    if (!table || typeof table.addEventListener !== "function") return null;

    table.addEventListener("click", async (event) => {
        const localTarget = event.target;


        const ksBtnClasses = localTarget
            ? [...localTarget.classList].filter((cls) => cls.startsWith("ks-btn"))
            : [];

        switch (ksBtnClasses[0]) {
            case "ks-btn-show":
                // handlers.onShow?.({ event, button: localTarget, row });
                break;

            case "ks-btn-edit":
                // handlers.onEdit?.({ event, button: localTarget, row });
                break;

            case "ks-btn-delete":
                // handlers.onDelete?.({ event, button: localTarget, row });
                break;

            case "ks-btn-save":
                // handlers.onSave?.({ event, button: localTarget, row });

                const presentRowAsObject = onSaveFunc(localTarget);

                await actions?.onSave({ presentRowAsObject });

                break;

            default:
                break;
        };
    });

    return table;
}

export default hookTableClick;