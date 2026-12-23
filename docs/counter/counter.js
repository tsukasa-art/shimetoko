const $ = (s) => document.querySelector(s);
const dialog = $("dialog"),
  ticket = $(".ticket"),
  cash = $("#cash");
const narrow = matchMedia("(max-width:900px)");
const yen = (n) =>
  (n < 0 ? "−" : "") + "¥" + Math.abs(n).toLocaleString("ja-JP");
const items = [
  ["カット", 4800, "haircut"],
  ["幼児カット", 1800, "haircut"],
  ["小・中学生カット", 2400, "haircut"],
  ["高校生カット", 3200, "haircut"],
  ["シャンプーカット", 5900, "haircut"],
  ["前髪カット", 1000, "haircut"],
  ["おしゃれ染め", 6600, "color"],
  ["白髪染め (リタッチ)", 4900, "color"],
  ["白髪染め (全体染め)", 6200, "color"],
  ["ナチュラルパーマ", 8200, "perm"],
  ["縮毛矯正", 13500, "perm"],
  ["スタンプ割", -300, "option"],
  ["シャンプー", 1000, "product"],
  ["トリートメント", 3300, "product"],
  ["ヘアブラシ", 5900, "product"],
  ["クリーム", 11000, "product"],
];
const qty = items.map(() => 0);
const groups = ["popular", "haircut", "color", "perm", "product"];
let group = 0,
  total = 0;
function render() {
  const has = (type) => items.some((item, i) => qty[i] && item[2] === type);
  const discount = qty[0] ? (has("perm") ? 4800 : has("color") ? 2000 : 0) : 0;
  const reason = discount === 4800 ? "パーマ" : "カラー";
  const count = qty.reduce(
    (a, b, i) => a + (items[i][2] === "option" ? 0 : b),
    0,
  );
  let menu = "",
    bill = "";
  total = 0;
  items.forEach(([name, price, type], i) => {
    const n = qty[i],
      product = type === "product";
    const cost = price * n - (i === 0 ? discount : 0);
    total += cost;
    if (n) {
      bill +=
        '<div class="between"><span>' +
        name +
        (n > 1 ? " × " + n : "") +
        "</span><b>" +
        yen(cost) +
        "</b></div>";
      if (i === 0 && discount)
        bill +=
          '<div class="reduction">' +
          reason +
          "とセットで " +
          yen(price) +
          " → " +
          yen(cost) +
          "</div>";
    }
    if (group ? type !== groups[group] : ![0, 6, 7, 9, 11].includes(i)) return;
    const state = product
      ? 'aria-label="' +
        name +
        "を1点追加、単価" +
        price +
        "円、現在" +
        n +
        '点"'
      : 'aria-pressed="' + Boolean(n) + '"';
    menu +=
      '<div class="choice ' +
      (n ? "chosen" : "") +
      '"><button data-id="' +
      i +
      '" ' +
      state +
      '><span class="mark" aria-hidden="true">' +
      (n && !product ? "✓" : "＋") +
      '</span><span class="name">' +
      name +
      (product && n ? " × " + n : "") +
      (i === 0 && discount
        ? '<span class="why">' + reason + "とセット</span>"
        : "") +
      '</span><span class="price">' +
      yen(i === 0 && discount ? cost : price) +
      "</span></button>" +
      (product && n
        ? '<button class="minus" data-id="' +
          i +
          '" aria-label="' +
          name +
          'を1点減らす">−</button>'
        : "") +
      "</div>";
  });
  $("#menu").innerHTML = menu;
  $("#bill").innerHTML =
    bill ||
    '<p class="empty"><b>施術を選んでください</b>カットとおしゃれ染めを選ぶと、セット割引を試せます。</p>';
  $("#note").textContent = !count
    ? "カットとおしゃれ染めでセット割引を試せます。"
    : group === 4
      ? "＋で商品を追加し、−で減らせます。"
      : "選んだ施術をもう一度押すと取り消せます。";
  $("#count").textContent = discount ? "セット割適用" : count + "点 合計";
  $("#total").textContent = $("#mobileTotal").textContent = yen(total);
  $("#notice").textContent =
    (discount
      ? reason + "とセットでカットは" + (4800 - discount) + "円。"
      : "") +
    "合計" +
    total +
    "円";
  $("#open").disabled = cash.disabled = total <= 0;
  for (const b of $("#quick").children) b.disabled = total <= 0;
  balance();
}
$("#menu").onclick = (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  const i = Number(button.dataset.id);
  if (items[i][2] === "product")
    qty[i] += button.classList.contains("minus") ? -1 : 1;
  else qty[i] = 1 - qty[i];
  if (!qty.some((n, j) => n && items[j][2] !== "option")) qty[11] = 0;
  cash.value = "";
  render();
  const row = $('[data-id="' + i + '"]');
  const target =
    (button.classList.contains("minus") && row.nextElementSibling) || row;
  target.focus({ preventScroll: true });
  if (i === 11 && !qty[i] && total === 0)
    $("#note").textContent = "スタンプ割は施術か商品を選んでから使えます。";
};
function choose(i) {
  group = i;
  Array.from($("nav").children).forEach((b, j) =>
    b.setAttribute("aria-pressed", i === j),
  );
  render();
}
Array.from($("nav").children).forEach((b, i) => (b.onclick = () => choose(i)));
$("#scale").onclick = (e) => {
  const large = document.documentElement.classList.toggle("large");
  e.currentTarget.setAttribute("aria-pressed", large);
  e.currentTarget.lastChild.textContent = large ? "標準に戻す" : "文字を大きく";
};
function received() {
  const value = cash.value.normalize("NFKC");
  return /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(value)
    ? Number(value.replaceAll(",", ""))
    : NaN;
}
function balance() {
  const amount = received();
  const valid = Number.isFinite(amount);
  const short = amount < total;
  $("#confirm").disabled = !valid || short || total <= 0;
  $("#balance").classList.toggle(
    "short",
    Boolean(cash.value) && (!valid || short),
  );
  $("#label").textContent = !cash.value
    ? "お釣り"
    : !valid
      ? "数字で入力してください"
      : short
        ? "不足額"
        : "お釣り";
  $("#value").textContent = valid ? yen(Math.abs(amount - total)) : "—";
}
cash.onfocus = () => {
  cash.select();
};
cash.onblur = () => {
  if (Number.isFinite(received()))
    cash.value = received().toLocaleString("ja-JP");
};
cash.oninput = balance;
$("#balance").setAttribute("aria-live", "polite");
for (const b of $("#quick").children)
  b.onclick = () => {
    cash.value = (
      b.dataset.yen === "exact" ? total : Number(b.dataset.yen)
    ).toLocaleString("ja-JP");
    balance();
  };
$("#open").onclick = () => {
  dialog.append(ticket);
  dialog.showModal();
  dialog.scrollTop = 0;
};
function closeSheet() {
  if (dialog.open) dialog.close();
  $("#host").append(ticket);
}
$("#close").onclick = closeSheet;
dialog.oncancel = (e) => {
  e.preventDefault();
  if ($("#done").hidden) closeSheet();
  else reset();
};
narrow.onchange = () => {
  if (!narrow.matches) closeSheet();
  else if (!$("#done").hidden) $("#open").click();
};
$("#pay").onsubmit = (e) => {
  e.preventDefault();
  balance();
  if ($("#confirm").disabled) return;
  $("#given").textContent = yen(received());
  $("#returned").textContent = $("#value").textContent;
  $("#pay").hidden = $("#close").hidden = $(".desk").inert = true;
  $("#done").hidden = false;
  $("#done h2").focus();
};
function reset() {
  $("#pay").hidden = $("#close").hidden = $(".desk").inert = false;
  $("#done").hidden = true;
  closeSheet();
  qty.fill(0);
  cash.value = "";
  choose(0);
  $("nav button").focus();
}
$("#next").onclick = reset;
render();
