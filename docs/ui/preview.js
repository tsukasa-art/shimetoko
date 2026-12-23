// UI検討用の固定例。DB・店舗の設定・ブラウザの保存領域には触れない。
const byId = id => document.getElementById(id)
const yen = n => '¥' + n.toLocaleString('ja-JP')
const paid = byId('paid')
const submit = byId('submit')
const examples = {
  empty: [null, 'まだ入力していないとき', '未入力と、お釣りがちょうど0円のときを区別します。'],
  short: [5000, '不足額をそのまま伝える', '足りない金額を正の数で表示し、確定を止めます。'],
  ready: [10000, '対象と金額を読み合わせる', '確定ボタンに対象と請求額を表示します。操作後の保存はシミュレーションです。'],
  busy: [10000, '二重操作を防ぐ', '金額と対象を固定し、保存中と表示します。見本は他の状態を選ぶまで停止します。'],
  error: [10000, '入力した内容を残す', '明細と預かり金を保持したまま再試行できます。'],
  done: [10000, 'お釣りを手渡すまで', '完了後も確定内容を確認できます。次の会計を始めるときに表示を切り替えます。'],
}
const all = () => document.querySelector('input[name=who]:checked').value === 'all'
const amount = () => all() ? 10400 : 9400
let mode = 'ready'
let timer
function render(next) {
  clearTimeout(timer)
  const total = amount()
  const diff = Number(paid.value) - total
  mode = next || (!paid.value ? 'empty' : diff < 0 ? 'short' : 'ready')
  const locked = mode === 'busy' || mode === 'done'
  const target = all() ? '全員' : 'お客様 1'
  byId('scope').disabled = locked
  paid.disabled = locked
  document.querySelectorAll('[data-pay]').forEach(b => b.disabled = locked)
  for (const b of document.querySelectorAll('[data-case]')) {
    b.setAttribute('aria-pressed', String(b.dataset.case === mode))
  }
  byId('noteTitle').textContent = examples[mode][1]
  byId('note').textContent = examples[mode][2]
  byId('second').hidden = !all()
  byId('total').textContent = yen(total)
  const short = mode === 'short'
  byId('balance').classList.toggle('short',short)
  byId('caption').textContent = short ? '不足額' : 'お釣り'
  byId('change').textContent = mode === 'empty' ? '—' : yen(Math.abs(diff))
  const status = byId('status')
  status.className = mode
  status.textContent = ({
    busy: '保存中…', error: '保存できませんでした。明細は残っています。',
    done: '会計完了　お釣り ' + yen(diff)
  })[mode] || ''
  submit.disabled = ['empty','short','busy'].includes(mode)
  submit.textContent = ({
    busy: '保存中…', done: '見本を最初に戻す',
    error: target + '　' + yen(total) + ' を再試行'
  })[mode] || target + '　' + yen(total) + ' を確定'
}
function example(key) {
  const value = examples[key][0]
  paid.value = value === null ? '' : String(value + (all() && value === 10000 ? 1000 : 0))
  render(key)
}
document.querySelectorAll('[data-theme]').forEach(b => {
  b.onclick = () => {
    document.documentElement.dataset.theme = b.dataset.theme
    for (const option of byId('themes').querySelectorAll('button')) {
      option.setAttribute('aria-pressed',String(option === b))
    }
  }
})
document.querySelectorAll('[data-case]').forEach(b => b.onclick = () => example(b.dataset.case))
document.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => {
  paid.value = b.dataset.pay === 'exact' ? String(amount()) : b.dataset.pay
  render()
})
byId('scope').onchange = () => example('empty')
paid.oninput = () => {
  paid.value = paid.value.normalize('NFKC').replace(/[^0-9]/g,'')
  render()
}
submit.onclick = () => {
  if (mode === 'done') {
    document.querySelector('[value=one]').checked = true
    example('empty')
    paid.focus()
  } else if (mode === 'ready' || mode === 'error') {
    render('busy')
    timer = setTimeout(() => { render('done'); submit.focus() }, 550)
  }
}
example('ready')
