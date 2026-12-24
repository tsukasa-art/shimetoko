// 案04だけで使う、お客様一覧と商品検索。会計状態はatelier.jsに集約する。
window.folio = (() => {
  const codes = new Map();
  const pageSize = 8;
  let limit = pageSize;
  const normalize = (value) =>
    value
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96))
      .replace(/[\s-]/g, "");
  function buildCatalog() {
    const variants = [
      "モイスト",
      "スムース",
      "リペア",
      "カラーケア",
      "ボリューム",
      "スカルプ",
    ];
    for (const [label, price] of [
      ["シャンプー", 1800],
      ["トリートメント", 2200],
      ["ヘアオイル", 2600],
      ["ヘアミルク", 1900],
      ["ヘアミスト", 1600],
      ["ヘアマスク", 2400],
    ]) {
      variants.forEach((variant, i) =>
        items.push([variant + " " + label, price + i * 100, "product"]),
      );
    }
    items.forEach(([, , type], i) => {
      if (type !== "product") return;
      const digits = String(200000000001 + codes.size);
      const sum = [...digits].reduce(
        (sum, d, j) => sum + Number(d) * (j % 2 ? 3 : 1),
        0,
      );
      codes.set(digits + ((10 - (sum % 10)) % 10), i);
    });
  }
  let previousGroup;
  function filter(group) {
    if (previousGroup !== group) $("#catalog").scrollTop = 0;
    previousGroup = group;
    $("#finder").hidden = group !== 4;
    $("#more").hidden = true;
    if (group !== 4) {
      $("#query").value = "";
      limit = pageSize;
      return;
    }
    const key = normalize($("#query").value);
    const ids = [];
    for (const [code, i] of codes) {
      if (normalize(items[i][0]).includes(key) || code.includes(key))
        ids.push(i);
    }
    $("#more").hidden = ids.length <= limit;
    $("#results").textContent = ids.length
      ? ids.length + "件中 " + Math.min(limit, ids.length) + "件を表示"
      : "見つかりません。商品名か番号を確認してください。";
    return new Set(ids.slice(0, limit));
  }
  let previousTarget;
  function refresh(bills, active) {
    const target = state.all ? "all" : active.id;
    if (previousTarget !== target) $("#bill").scrollTop = 0;
    previousTarget = target;
    const compact = bills.length > 2;
    const position = bills.indexOf(active);
    $("#people").classList.toggle("compact", compact);
    $("#prev-person").hidden = $("#next-person").hidden = !compact;
    $("#prev-person").disabled = position === 0;
    $("#next-person").disabled = position === bills.length - 1;
    $("#list").innerHTML = "一覧 <span>" + bills.length + "</span>";
    const tab = $("#people [aria-pressed=true]");
    if (active.rows.length || bills.length > 1) {
      const close = document.createElement("button");
      close.type = "button";
      close.id = "remove-current";
      close.textContent = "×";
      close.title = "お客様 " + active.id + " を削除";
      close.setAttribute("aria-label", close.title);
      close.onclick = (event) => {
        event.stopPropagation();
        remove(active.id);
      };
      tab.after(close);
    }
    $("#entries").innerHTML = bills
      .map(
        (b) =>
          '<div class="entry"><button data-switch="' +
          b.id +
          '" aria-pressed="' +
          (b.id === active.id) +
          '">お客様 ' +
          b.id +
          "<b>" +
          (b.sum ? yen(b.sum) : "未入力") +
          '</b></button><button data-remove="' +
          b.id +
          '" aria-label="お客様 ' +
          b.id +
          ' を削除" ' +
          (bills.length === 1 && !b.sum ? "disabled" : "") +
          ">削除</button></div>",
      )
      .join("");
  }
  function remove(id) {
    const index = state.people.findIndex((p) => p.id === id);
    if (index < 0) return;
    const bill = quote(state.people[index]);
    if (
      bill.rows.length &&
      !window.confirm(
        "お客様 " + id + " の明細（" + yen(bill.sum) + "）を削除しますか？",
      )
    )
      return;
    remember();
    state.people.splice(index, 1);
    if (!state.people.length) state.people.push({ id: state.next++, q: {} });
    if (state.id === id)
      state.id = state.people[Math.min(index, state.people.length - 1)].id;
    if (!quote(current()).sum) state.all = false;
    update();
    $("#notice").textContent =
      "お客様 " + id + " を削除しました。元に戻せます。";
    if ($("#roster").open) $("#roster").close();
    $("#people [aria-pressed=true]").focus({ preventScroll: true });
  }
  let loadReader;
  function decoder() {
    if (!loadReader)
      loadReader = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "reader.local/reader.js";
        script.onload = () => resolve(window.ZXingWASM);
        script.onerror = reject;
        document.head.append(script);
      });
    return loadReader;
  }
  let attempt = 0;
  let matched;
  function resetScan() {
    attempt++;
    matched = undefined;
    $("#insert").hidden = $("#label-image").hidden = true;
    $("#result").textContent = "";
    $("#photo").value = "";
  }
  async function scan(file) {
    resetScan();
    const token = attempt;
    $("#result").textContent = "読み取り中…";
    try {
      const lib = await decoder();
      if (token !== attempt) return;
      if (!file) {
        $("#label-image").src = window.salonSample;
        $("#label-image").hidden = false;
        file = await (await fetch(window.salonSample)).blob();
      }
      const results = await lib.readBarcodes(file, {
        formats: ["EAN-13", "EAN-8"],
        tryHarder: true,
        maxNumberOfSymbols: 2,
      });
      if (token !== attempt) return;
      if (results.length !== 1) {
        $("#result").textContent = results.length
          ? "1つのコードだけを写してください。"
          : "読み取れませんでした。商品名でも検索できます。";
        return;
      }
      const code = results[0].text;
      matched = codes.get(code);
      if (matched === undefined) {
        $("#result").textContent = code + " はデモ未登録です。";
        return;
      }
      const [name, price] = items[matched];
      $("#result").textContent = code + "　" + name + "　" + yen(price);
      $("#insert").textContent = "お客様 " + state.id + " に1点追加";
      $("#insert").hidden = false;
    } catch {
      if (token === attempt)
        $("#result").textContent =
          "読み取りを利用できません。商品名か番号で検索してください。";
    }
  }
  function initialize() {
    buildCatalog();
    // キーボードでスクロールできる領域だけをタブ移動の対象にする。
    for (const region of [$("#catalog"), $("#bill")]) {
      const syncFocus = () => {
        const scrollable =
          getComputedStyle(region).overflowY === "auto" &&
          region.scrollHeight > region.clientHeight + 1;
        if (scrollable) region.tabIndex = 0;
        else region.removeAttribute("tabindex");
      };
      new ResizeObserver(syncFocus).observe(region);
      new MutationObserver(syncFocus).observe(region, {
        childList: true,
        subtree: true,
      });
    }
    function step(direction) {
      const index = state.people.indexOf(current());
      const person = state.people[index + direction];
      if (person) select(person.id);
    }
    $("#prev-person").onclick = () => step(-1);
    $("#next-person").onclick = () => step(1);
    $("#list").onclick = () => {
      $("#roster").showModal();
      $("#entries [aria-pressed=true]").focus();
    };
    $("#entries").onclick = (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.remove) return remove(+btn.dataset.remove);
      $("#roster").close();
      select(+btn.dataset.switch);
    };
    for (const b of document.querySelectorAll("[data-dismiss]"))
      b.onclick = () => b.closest("dialog").close();
    $("#query").oninput = () => {
      $("#catalog").scrollTop = 0;
      limit = pageSize;
      menu();
    };
    $("#more").onclick = () => {
      limit += pageSize;
      menu();
    };
    $("#scan").onclick = () => {
      resetScan();
      $("#reader").showModal();
    };
    $("#reader").onclose = resetScan;
    $("#pick").onclick = () => $("#photo").click();
    $("#photo").onchange = (e) => {
      const file = e.target.files[0];
      if (file) scan(file);
    };
    $("#sample").onclick = () => scan();
    $("#insert").onclick = () => {
      if (matched === undefined || !$("#reader").open) return;
      const i = matched;
      $("#reader").close();
      $("#query").value = items[i][0];
      limit = pageSize;
      menu();
      $('#menu [data-id="' + i + '"]').click();
    };
  }
  return { initialize, filter, refresh };
})();
