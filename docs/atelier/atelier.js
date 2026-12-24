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
const guest = $("#guest");
const groups = ["popular", "haircut", "color", "perm", "product"];
let group = 0,
  total = 0;
const stack = [];
let state = {
  people: [
    { id: 1, q: { 0: 1, 6: 1 } },
    { id: 2, q: { 12: 1 } },
  ],
  id: 1,
  all: false,
  next: 3,
};
const current = () => state.people.find((p) => p.id === state.id);
function quote({ id, q }) {
  const has = (type) => items.some((item, i) => q[i] && item[2] === type);
  const offer = has("perm") ? "パーマ" : has("color") ? "カラー" : "";
  const rows = items.flatMap(([name, price], i) => {
    if (!q[i]) return [];
    const cost =
      i === 0 && offer ? (offer === "パーマ" ? 0 : 2800) : price * q[i];
    const reason =
      i === 0 && offer
        ? offer + "セット割引　" + yen(price) + " → " + yen(cost)
        : "";
    return [
      {
        id: i,
        offer,
        name: name + (q[i] > 1 ? " × " + q[i] : ""),
        cost,
        reason,
      },
    ];
  });
  return { id, rows, sum: rows.reduce((sum, r) => sum + r.cost, 0) };
}
function lines(bills, editable) {
  return bills
    .map(({ id, rows, sum }) => {
      const jump =
        editable && bills.length > 1
          ? '<button data-edit="' + id + '">修正</button>'
          : "";
      const heading =
        bills.length > 1 || editable
          ? '<div class="between sub"><span>お客様 ' +
            id +
            "</span>" +
            jump +
            (bills.length > 1 ? "<b>" + yen(sum) + "</b>" : "") +
            "</div>"
          : "";
      return (
        '<section data-customer="' +
        id +
        '">' +
        heading +
        rows
          .map(
            (r) =>
              '<div class="between line" data-item="' +
              r.id +
              '"><span>' +
              r.name +
              "</span><b>" +
              yen(r.cost) +
              "</b></div>" +
              (r.reason ? '<div class="reason">' + r.reason + "</div>" : ""),
          )
          .join("") +
        "</section>"
      );
    })
    .join("");
}
function menu() {
  const matches = window.folio?.filter(group);
  const q = current().q;
  const includeSelected = $("#menu").hasAttribute("data-include-selected");
  $("#menu").innerHTML = items
    .map(([name, price, type], i) => {
      const popular = [0, 6, 7, 9, 11].includes(i);
      const featured = popular || (includeSelected && q[i]);
      if (matches && !matches.has(i)) return "";
      if (group ? type !== groups[group] : !featured) return "";
      const n = q[i] || 0,
        product = type === "product";
      const stateAttr = product
        ? 'aria-label="' +
          name +
          "を追加、現在" +
          n +
          "点、単価" +
          price +
          '円"'
        : 'aria-pressed="' + Boolean(n) + '"';
      if (product && window.productControls)
        return window.productControls(i, name, price, n);
      const row = i === 0 && n ? quote(current()).rows[0] : null;
      return (
        '<div class="choice ' +
        (n ? "chosen" : "") +
        '"><button data-id="' +
        i +
        '" ' +
        stateAttr +
        '><span class="mark" aria-hidden="true">' +
        (n && !product ? "✓" : "＋") +
        '</span><span class="name">' +
        name +
        (product && n ? " × " + n : "") +
        (row?.reason ? '<span class="why">セット割引</span>' : "") +
        '</span><span class="price">' +
        yen(row?.cost ?? price) +
        "</span></button>" +
        (product && n
          ? '<button class="minus" data-id="' +
            i +
            '" aria-label="' +
            name +
            'を1点減らす">−</button>'
          : "") +
        "</div>"
      );
    })
    .join("");
  $("#note").textContent =
    group === 4 ||
    (!group &&
      includeSelected &&
      items.some((item, i) => item[2] === "product" && q[i]))
      ? "＋で追加、−で1点減らせます。"
      : "選んだ施術はもう一度押すと外せます。";
}
// 直前に変えた行だけを、親ページや商品一覧を動かさずに見せる。
function revealRow(pane, row) {
  if (!row || !pane.clientHeight || getComputedStyle(pane).overflowY !== "auto")
    return;
  const view = pane.getBoundingClientRect();
  const rect = row.getBoundingClientRect();
  if (rect.top < view.top) pane.scrollTop += Math.floor(rect.top - view.top);
  else if (rect.bottom > view.bottom)
    pane.scrollTop += Math.ceil(rect.bottom - view.bottom);
}
function render(change) {
  const bills = state.people.map(quote);
  const filled = bills.filter((b) => b.sum > 0);
  // 合算対象が1人になったら、その人を明示して個別会計へ戻す。
  if (state.all && filled.length < 2) {
    state.all = false;
    if (filled.length) state.id = filled[0].id;
  }
  const active = bills.find((b) => b.id === state.id);
  const selected = state.all ? filled : [active];
  const sum = filled.reduce((a, b) => a + b.sum, 0);
  total = state.all ? sum : active.sum;
  const target = state.all
    ? filled.length + "名まとめて"
    : "お客様 " + active.id;
  $("#people").innerHTML = bills
    .map(
      (b) =>
        '<button data-person="' +
        b.id +
        '" aria-pressed="' +
        (b === active) +
        '">お客様 ' +
        b.id +
        "<b>" +
        yen(b.sum) +
        "</b></button>",
    )
    .join("");
  window.folio?.refresh(bills, active);
  $("#undo").disabled = !stack.length;
  $("#undo").textContent = stack.at(-1)?.paid ? "前の会計を取消" : "↶ 元に戻す";
  $("#scope").hidden = filled.length < 2 || (!active.sum && !state.all);
  $("#one").disabled = !active.sum;
  $("#one").innerHTML = "この方だけ<b>" + yen(active.sum) + "</b>";
  $("#all").innerHTML = filled.length + "名まとめて<b>" + yen(sum) + "</b>";
  $("#one").setAttribute("aria-pressed", !state.all);
  $("#all").setAttribute("aria-pressed", state.all);
  $("#bill").innerHTML = total
    ? lines(selected, true)
    : "<p>お客様 " + active.id + " の施術や商品を選んでください。</p>";
  window.renderSelection?.(selected, active, change);
  $("#detail").innerHTML = lines(selected, false);
  for (const id of ["#total", "#due", "#mobileTotal"])
    $(id).textContent = yen(total);
  $("#count").textContent = target;
  $("#confirm").textContent = target + "の会計を確定";
  $("#notice").textContent = target + " 合計" + total + "円";
  if ($("#preview")) $("#preview").disabled = !total;
  $("#show").disabled = $("#open").disabled = cash.disabled = !total;
  for (const button of $("#quick").children) {
    const preset = button.dataset.yen;
    button.disabled = !total || (preset !== "exact" && Number(preset) < total);
  }
  menu();
  balance();
  if (change) {
    const group = $("#bill").querySelector(
      '[data-customer="' + change.person + '"]',
    );
    revealRow(
      $("#bill"),
      group?.querySelector('[data-item="' + change.item + '"]'),
    );
    if (group)
      $("#notice").textContent =
        "お客様 " +
        change.person +
        " " +
        items[change.item][0] +
        " " +
        change.quantity +
        "点。" +
        $("#notice").textContent;
  }
}
function update(change) {
  cash.value = "";
  render(change);
}
function remember(paid = 0) {
  stack.push({ snapshot: structuredClone(state), paid });
}
function undo() {
  if (!stack.length) return;
  state = stack.pop().snapshot;
  update();
}
$("#undo").onclick = () => {
  const payment = stack.at(-1)?.paid;
  if (
    payment &&
    !window.confirm(
      yen(payment) + " の会計を取り消し、会計前の明細に戻しますか？",
    )
  )
    return;
  undo();
};
$("#add").onclick = () => {
  remember();
  state.id = state.next++;
  state.people.push({ id: state.id, q: {} });
  state.all = false;
  update();
  $("#people [aria-pressed=true]").focus();
};
function select(id) {
  // 編集する人の変更では会計範囲を変えない。
  if (state.id !== id) {
    state.id = id;
    update();
  }
  $("#people [aria-pressed=true]").focus();
}
$("#people").onclick = (e) => {
  const b = e.target.closest("button");
  if (b) select(+b.dataset.person);
};
$("#bill").onclick = (e) => {
  const b = e.target.closest("[data-edit]");
  if (!b) return;
  closeSheet();
  select(+b.dataset.edit);
};
$("#menu").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  changeItem(+btn.dataset.id, { minus: btn.classList.contains("minus") });
};
function changeItem(i, { minus, source = "menu" }) {
  const q = current().q;
  if (i === 11 && !quote(current()).sum) {
    $("#note").textContent = "施術か商品を選んでから割引を使えます。";
    if ($("#chosen p")) $("#chosen p").textContent = $("#note").textContent;
    return;
  }
  remember();
  q[i] =
    items[i][2] === "product" ? (q[i] || 0) + (minus ? -1 : 1) : Number(!q[i]);
  if (!Object.keys(q).some((k) => k !== "11" && q[k])) q[11] = 0;
  update({ person: state.id, item: i, quantity: q[i] });
  if (source === "selection") return;
  const row = $('[data-id="' + i + '"]');
  const focusTarget = row
    ? (minus && !row.nextElementSibling?.disabled && row.nextElementSibling) ||
      row
    : $("nav [aria-pressed=true]");
  focusTarget.focus({ preventScroll: true });
}
Array.from($("nav").children).forEach(
  (b, j) =>
    (b.onclick = () => {
      group = j;
      for (const el of $("nav").children)
        el.setAttribute("aria-pressed", el === b);
      menu();
    }),
);
$("#scale").onclick = (e) => {
  const large = document.documentElement.classList.toggle("large");
  e.currentTarget.setAttribute("aria-pressed", large);
  e.currentTarget.lastChild.textContent = large ? "標準に戻す" : "文字を大きく";
};
for (const b of $("#scope").children)
  b.onclick = () => {
    if (state.all === (b.id === "all")) return;
    state.all = b.id === "all";
    update();
  };
function received() {
  const value = cash.value.normalize("NFKC");
  return /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(value)
    ? Number(value.replaceAll(",", ""))
    : NaN;
}
function balance() {
  $("#clear-cash").disabled = !cash.value;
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
$("#clear-cash").onclick = () => {
  cash.value = "";
  balance();
};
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
};
narrow.onchange = () => {
  if (!narrow.matches) closeSheet();
  else if (!$("#done").hidden) $("#open").click();
};
$("#show").onclick = () => {
  guest.showModal();
  guest.scrollTop = 0;
};
if ($("#preview")) $("#preview").onclick = $("#show").onclick;
$("#back").onclick = () => guest.close();
function complete(done) {
  $("#done").hidden = !done;
  for (const s of ["#scope", "#show", "#pay", "#close"]) $(s).hidden = done;
  $(".desk").inert = done;
}
$("#pay").onsubmit = (e) => {
  e.preventDefault();
  balance();
  if ($("#confirm").disabled || !$("#done").hidden) return;
  remember(total);
  $("#given").textContent = yen(received());
  $("#returned").textContent = $("#value").textContent;
  $("#bill")
    .querySelectorAll("button")
    .forEach((b) => b.remove());
  state.people = state.people.filter((p) =>
    state.all ? !quote(p).sum : p.id !== state.id,
  );
  $("#next").textContent = state.people.length
    ? "お客様 " + state.people[0].id + " の入力へ"
    : "次のお客様へ";
  complete(true);
  $("#done h2").focus();
};
$("#correct").onclick = () => {
  complete(false);
  undo();
  $("#show").focus();
};
$("#next").onclick = () => {
  complete(false);
  closeSheet();
  if (!state.people.length) state.people.push({ id: state.next++, q: {} });
  state.id = state.people[0].id;
  state.all = false;
  update();
  $("#people [aria-pressed=true]").focus();
};
window.folio?.initialize();
render();
