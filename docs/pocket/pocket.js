// 比較中も同じ伝票、会計対象、選択カテゴリを保つ。
let currentSelection;
window.renderSelection = (selected, active) => {
  const combined = selected.length > 1;
  const label = combined
    ? selected.length + "名まとめて"
    : "お客様 " + active.id;
  $("#who").textContent = label + " の明細";
  if (currentSelection !== label) $("#chosen").scrollTop = 0;
  currentSelection = label;
  $("#chosen").innerHTML = combined
    ? selected
        .map(
          (b) =>
            '<div class="picked"><button data-target="' +
            b.id +
            '">お客様 ' +
            b.id +
            " を修正</button><b>" +
            yen(b.sum) +
            "</b></div>",
        )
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
