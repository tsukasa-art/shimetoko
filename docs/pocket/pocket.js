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
let currentSelection;
window.renderSelection = (selected, active, change) => {
  const combined = selected.length > 1;
  const label = combined
    ? selected.length + "名まとめて"
    : "お客様 " + active.id;
  $("#who").textContent = label + " の明細";
  if (currentSelection !== label) $("#chosen").scrollTop = 0;
  currentSelection = label;
  $("#chosen").innerHTML = combined
    ? selected
        .map((b) => {
          const note =
            change?.person === b.id
              ? "<small>" +
                items[change.item][0] +
                (change.quantity ? " × " + change.quantity : " を削除") +
                "</small>"
              : "";
          return (
            '<div class="picked"><button data-target="' +
            b.id +
            '">お客様 ' +
            b.id +
            " を修正" +
            note +
            "</button><b>" +
            yen(b.sum) +
            "</b></div>"
          );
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
  const compareSquare = new URLSearchParams(location.search).has("square");
  if (compareSquare) {
    $("#soft").textContent = "角形";
    $("#soft").id = "square";
  }
  const style = (mode) => {
    document.documentElement.classList.toggle("bold", mode === "bold");
    document.documentElement.classList.toggle("square", mode === "square");
    for (const button of $(".modes").children)
      button.setAttribute("aria-pressed", button.id === mode);
  };
  style(location.hash === "#bold" ? "bold" : compareSquare ? "square" : "soft");
  for (const button of $(".modes").children)
    button.onclick = () => style(button.id);
  $("#chosen").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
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
