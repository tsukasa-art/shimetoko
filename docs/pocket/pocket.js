// 比較中も同じ伝票、会計対象、選択カテゴリを保つ。
// 数量が0でも増減の場所を確保する。表示名はデモの固定カタログから取得。
window.productControls = (id, name, price, n) => `
 <div class="choice product-row ${n ? "chosen" : ""}">
  <button data-id="${id}" aria-label="${name}を追加、現在${n}点、単価${price}円">
   <span class="name">${name}</span>
   <span class="price">${yen(price)}</span>
   <span class="units" aria-hidden="true">${n}</span>
   <span class="mark" aria-hidden="true">＋</span>
  </button>
  <button class="minus" data-id="${id}" aria-label="${name}を1点減らす" ${n ? "" : "disabled"}>−</button>
 </div>`;
// クリアは明細単位で履歴に積み、お客様の枠と他の人の注文を残す。
function clearButton(id, active) {
  const button = document.createElement("button");
  button.id = id;
  button.type = "button";
  button.disabled = !active.rows.length;
  button.textContent = id === "clear-bill" ? "明細をクリア" : "クリア";
  button.setAttribute("aria-label", `お客様 ${active.id} の明細をクリア`);
  button.onclick = () => {
    if (state.id !== active.id || button.disabled || !$("#done").hidden) return;
    remember();
    current().q = {};
    closeSheet();
    update();
    $("#notice").textContent =
      `お客様 ${active.id} の明細をクリアしました。` + $("#notice").textContent;
    $("#undo").focus({ preventScroll: true });
  };
  return button;
}

let currentSelection;
window.renderSelection = (selected, active, change) => {
  const combined = selected.length > 1;
  const label = combined
    ? selected.length + "名まとめて"
    : "お客様 " + active.id;
  $("#who").innerHTML = label + "<span> の明細</span>";
  if (currentSelection !== label) $("#chosen").scrollTop = 0;
  currentSelection = label;
  $("#chosen").innerHTML = combined
    ? selected
        .map((b) => {
          const editing = b.id === active.id;
          const note =
            change?.person === b.id
              ? `<small>${items[change.item][0]}${change.quantity ? " × " + change.quantity : " を削除"}</small>`
              : "";
          return `<div class="picked">
            <button data-target="${b.id}" ${editing ? "disabled" : ""}>お客様 ${b.id} ${editing ? "編集中" : "を修正"}${note}</button>
            <b>${yen(b.sum)}</b>
          </div>`;
        })
        .join("")
    : active.rows
        .map(
          (row) =>
            '<div class="picked"><div>' +
            row.name +
            (row.reason
              ? "<small>" + row.offer + "セット割引適用</small>"
              : "") +
            "</div><b>" +
            yen(row.cost) +
            '</b><button data-reduce="' +
            row.id +
            '" aria-label="' +
            row.name +
            'を1点減らす">−</button></div>',
        )
        .join("") || "<p>施術や商品を選んでください</p>";
  $("#clear-selection")?.remove();
  const mobileRow = combined
    ? $("#chosen [data-target]:disabled")?.parentElement
    : $("#selection .between");
  mobileRow?.insertBefore(
    clearButton("clear-selection", active),
    mobileRow.querySelector("b, #undo"),
  );

  const heading = $(`#bill [data-customer="${active.id}"] .sub`);
  if (heading) {
    heading.insertBefore(
      clearButton("clear-bill", active),
      heading.querySelector("b"),
    );
  } else if (!combined) {
    $("#bill p").append(clearButton("clear-bill", active));
  }

  if (change) {
    const key = combined
      ? '[data-target="' + change.person + '"]'
      : '[data-reduce="' + change.item + '"]';
    revealRow(
      $("#chosen"),
      $("#chosen").querySelector(key)?.closest(".picked"),
    );
  }
};
document.addEventListener("DOMContentLoaded", () => {
  const placeUndo = () => {
    const controls = narrow.matches ? $("#selection .between") : $(".tools");
    controls.append($("#undo"));
  };
  placeUndo();
  narrow.addEventListener("change", placeUndo);
  const params = new URLSearchParams(location.search);
  const trial = params.has("trial");
  if (trial) {
    document.documentElement.dataset.palette = params.get("palette") || "sea";
    $("#square").textContent = "簡素";
    $("#square").id = "refined";
  }
  const style = (mode) => {
    document.documentElement.classList.toggle("refined", mode === "refined");
    document.documentElement.classList.toggle("bold", mode !== "square");
    document.documentElement.classList.toggle("square", mode === "square");
    for (const button of $(".modes").children)
      button.setAttribute("aria-pressed", button.id === mode);
  };
  style(location.hash === "#bold" ? "bold" : trial ? "refined" : "square");
  for (const button of $(".modes").children)
    button.onclick = () => style(button.id);
  $("#chosen").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || b.id === "clear-selection") return;
    if (b.dataset.target) {
      select(+b.dataset.target);
      return;
    }
    const id = +b.dataset.reduce;
    changeItem(id, { minus: true, source: "selection" });
    const next = $('[data-reduce="' + id + '"]') || $("#undo");
    next.focus({ preventScroll: true });
  };
});
