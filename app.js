"use strict";

/* 全銀コード検索：静的サイト。banks.json を先読みし、支店インデックス
   (branches-index.json, 約2MB) は支店名検索が必要になった時点で遅延ロード。
   支店一覧は金融機関ごとの branches/<code>.json を都度取得する。 */

const state = {
  banks: [],            // [{code,name,kana,hira,roma,_f:[正規化済み検索文字列]}]
  bankByCode: new Map(),
  branchIndex: null,    // [[bankCode, branchCode, name, kana, hira, roma, 正規化済み], ...]
  branchIndexLoading: null,
  branchCache: new Map(), // bankCode -> {branchCode: {code,name,kana,hira,roma}}
  selectedBank: null,   // bankCode or null
  mode: "forward",
};

/* ---------- 正規化（表記揺れ吸収） ---------- */
const SMALL_KANA = { "ァ": "ア", "ィ": "イ", "ゥ": "ウ", "ェ": "エ", "ォ": "オ",
  "ッ": "ツ", "ャ": "ヤ", "ュ": "ユ", "ョ": "ヨ", "ヮ": "ワ",
  "ヰ": "イ", "ヱ": "エ", "ヲ": "オ" };

function norm(s) {
  if (!s) return "";
  let t = String(s).normalize("NFKC").toLowerCase();
  // ひらがな → カタカナ
  t = t.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  // 小書きカナ → 大きく（全銀カナは「ジユ」のように大書き表記）
  t = t.replace(/[ァィゥェォッャュョヮヰヱヲ]/g, (c) => SMALL_KANA[c] || c);
  // 空白・中黒・ハイフン類を除去
  t = t.replace(/[\s・\-‐ー－―]/g, "");
  return t;
}

function normDigits(s) {
  return String(s || "").normalize("NFKC").replace(/\D/g, "");
}

function searchFields(...vals) {
  return vals.map(norm).filter(Boolean);
}

function matches(fields, q) {
  return fields.some((f) => f.includes(q));
}

/* ---------- データ取得 ---------- */
async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + " " + res.status);
  return res.json();
}

async function loadBanks() {
  const data = await fetchJSON("data/banks.json");
  state.banks = Object.values(data).map((b) => ({
    ...b, _f: searchFields(b.name, b.kana, b.hira, b.roma),
  }));
  state.bankByCode = new Map(state.banks.map((b) => [b.code, b]));
}

function loadBranchIndex() {
  if (state.branchIndex) return Promise.resolve(state.branchIndex);
  if (!state.branchIndexLoading) {
    state.branchIndexLoading = fetchJSON("data/branches-index.json")
      .then((rows) => {
        state.branchIndex = rows.map((r) => [...r, norm(r[2] + r[3] + r[4] + r[5])]);
        return state.branchIndex;
      });
  }
  return state.branchIndexLoading;
}

async function loadBankBranches(code) {
  if (!state.branchCache.has(code)) {
    state.branchCache.set(code, await fetchJSON(`data/branches/${code}.json`));
  }
  return state.branchCache.get(code);
}

/* ---------- 描画ユーティリティ ---------- */
const $ = (id) => document.getElementById(id);
const resultsEl = () => $("results");
const statusEl = () => $("status");

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 1400);
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast(`${label} をコピーしました：${text}`);
}

function copyBtn(text, label, caption) {
  return `<button type="button" class="copy" data-copy="${esc(text)}" data-label="${esc(label)}">${esc(caption || "コピー")}</button>`;
}

function bankRowHTML(b) {
  return `<tr>
    <td>${esc(b.name)}<span class="kana">${esc(b.kana)}</span></td>
    <td class="code">${esc(b.code)}</td>
    <td class="actions">${copyBtn(b.code, "金融機関コード")}
      <button type="button" class="list" data-list="${esc(b.code)}">支店一覧</button></td>
  </tr>`;
}

function branchRowHTML(bank, br) {
  const both = bank.code + br.code;
  return `<tr>
    <td>${esc(bank.name)}<span class="kana">${esc(bank.kana)}</span></td>
    <td class="code">${esc(bank.code)}</td>
    <td>${esc(br.name)}<span class="kana">${esc(br.kana)}</span></td>
    <td class="code">${esc(br.code)}</td>
    <td class="actions">${copyBtn(bank.code, "金融機関コード", "銀行コード")}
      ${copyBtn(br.code, "支店コード")}
      ${copyBtn(both, "金融機関コード＋支店コード", "両方")}</td>
  </tr>`;
}

const BANK_TABLE_HEAD = `<table><caption></caption><thead><tr>
  <th>金融機関名</th><th class="code">金融機関コード</th><th></th></tr></thead><tbody>`;
const BRANCH_TABLE_HEAD = `<table><caption></caption><thead><tr>
  <th>金融機関名</th><th class="code">金融機関コード</th>
  <th>支店名</th><th class="code">支店コード</th><th></th></tr></thead><tbody>`;

function renderBankResults(list, caption) {
  const cap = 100;
  const shown = list.slice(0, cap);
  let html = BANK_TABLE_HEAD.replace("<caption></caption>",
    `<caption>${esc(caption)}（${list.length}件${list.length > cap ? `、上位${cap}件を表示` : ""}）</caption>`);
  html += shown.map(bankRowHTML).join("") + "</tbody></table>";
  resultsEl().innerHTML = html;
}

function renderBranchResults(rows, caption) {
  const cap = 200;
  const shown = rows.slice(0, cap);
  let html = BRANCH_TABLE_HEAD.replace("<caption></caption>",
    `<caption>${esc(caption)}（${rows.length}件${rows.length > cap ? `、上位${cap}件を表示` : ""}）</caption>`);
  html += shown.map(({ bank, br }) => branchRowHTML(bank, br)).join("") + "</tbody></table>";
  resultsEl().innerHTML = html;
}

/* ---------- 選択中金融機関 ---------- */
function setSelectedBank(code) {
  state.selectedBank = code;
  const b = code ? state.bankByCode.get(code) : null;
  for (const suffix of ["", "-r"]) {
    const box = $("selected-bank" + suffix);
    if (!box) continue;
    if (b) {
      $("selected-bank-label" + suffix).textContent =
        `選択中：${b.name}（${b.code}）— 支店はこの金融機関内を検索します`;
      box.classList.remove("hidden");
    } else {
      box.classList.add("hidden");
    }
  }
}

/* ---------- 正引き ---------- */
async function forwardSearch() {
  const bankQ = norm($("bank-query").value);
  const branchQ = norm($("branch-query").value);
  resultsEl().innerHTML = "";
  statusEl().textContent = "";

  if (state.selectedBank) {
    const bank = state.bankByCode.get(state.selectedBank);
    const branches = await loadBankBranches(bank.code);
    let list = Object.values(branches);
    if (branchQ) {
      list = list.filter((br) => matches(searchFields(br.name, br.kana, br.hira, br.roma), branchQ));
    }
    renderBranchResults(list.map((br) => ({ bank, br })),
      branchQ ? `${bank.name} の支店「${$("branch-query").value}」` : `${bank.name} の全支店`);
    return;
  }

  if (!bankQ && !branchQ) return;

  if (!branchQ) {
    const list = state.banks.filter((b) => matches(b._f, bankQ));
    renderBankResults(list, `金融機関「${$("bank-query").value}」`);
    return;
  }

  // 支店名あり：全支店インデックスから検索（必要なら金融機関名でも絞る）
  statusEl().textContent = "支店データを読み込み中…";
  const index = await loadBranchIndex();
  statusEl().textContent = "";
  let bankFilter = null;
  if (bankQ) {
    bankFilter = new Set(state.banks.filter((b) => matches(b._f, bankQ)).map((b) => b.code));
    if (bankFilter.size === 0) {
      resultsEl().innerHTML = "<p>金融機関が見つかりませんでした。</p>";
      return;
    }
  }
  const rows = [];
  for (const r of index) {
    if (bankFilter && !bankFilter.has(r[0])) continue;
    if (r[6].includes(branchQ)) {
      rows.push({ bank: state.bankByCode.get(r[0]),
                  br: { code: r[1], name: r[2], kana: r[3] } });
    }
  }
  renderBranchResults(rows, `支店「${$("branch-query").value}」`);
}

/* ---------- 逆引き ---------- */
async function reverseSearch() {
  const d = normDigits($("code-query").value);
  resultsEl().innerHTML = "";
  statusEl().textContent = "";
  if (!d) return;

  const showBank = (bank) => renderBankResults([bank], "金融機関コード " + bank.code);

  if (d.length === 4) {
    const bank = state.bankByCode.get(d);
    if (bank) { showBank(bank); setSelectedBank(d); }
    else resultsEl().innerHTML = `<p>金融機関コード ${esc(d)} は見つかりませんでした。</p>`;
    return;
  }
  if (d.length === 7) {
    const bank = state.bankByCode.get(d.slice(0, 4));
    if (!bank) {
      resultsEl().innerHTML = `<p>金融機関コード ${esc(d.slice(0, 4))} は見つかりませんでした。</p>`;
      return;
    }
    const branches = await loadBankBranches(bank.code);
    const br = branches[d.slice(4)];
    if (br) renderBranchResults([{ bank, br }], "コード " + d);
    else resultsEl().innerHTML = `<p>${esc(bank.name)} に支店コード ${esc(d.slice(4))} は見つかりませんでした。</p>`;
    return;
  }
  if (d.length === 3 && state.selectedBank) {
    const bank = state.bankByCode.get(state.selectedBank);
    const branches = await loadBankBranches(bank.code);
    const br = branches[d];
    if (br) renderBranchResults([{ bank, br }], `${bank.name} の支店コード ${d}`);
    else resultsEl().innerHTML = `<p>${esc(bank.name)} に支店コード ${esc(d)} は見つかりませんでした。</p>`;
    return;
  }
  statusEl().textContent = "金融機関コード4桁、または7桁（金融機関4桁＋支店3桁）で入力してください。支店コード3桁だけの場合は、先に正引きで金融機関を選択してください。";
}

/* ---------- イベント ---------- */
function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

function init() {
  const fwd = debounce(forwardSearch, 200);
  $("bank-query").addEventListener("input", fwd);
  $("branch-query").addEventListener("input", fwd);
  $("code-query").addEventListener("input", debounce(reverseSearch, 200));

  $("tab-forward").addEventListener("click", () => switchMode("forward"));
  $("tab-reverse").addEventListener("click", () => switchMode("reverse"));
  for (const id of ["clear-bank", "clear-bank-r"]) {
    $(id).addEventListener("click", () => {
      setSelectedBank(null);
      resultsEl().innerHTML = "";
      statusEl().textContent = "";
    });
  }

  resultsEl().addEventListener("click", async (ev) => {
    const copy = ev.target.closest("[data-copy]");
    if (copy) { copyText(copy.dataset.copy, copy.dataset.label); return; }
    const list = ev.target.closest("[data-list]");
    if (list) {
      setSelectedBank(list.dataset.list);
      switchMode("forward");
      await forwardSearch();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  loadBanks().then(() => {
    statusEl().textContent = "";
  }).catch(() => {
    statusEl().textContent = "データの読み込みに失敗しました。再読み込みしてください。";
  });

  fetchJSON("data/meta.json").then((m) => {
    $("data-date").textContent =
      `${m.updated_label}（金融機関 ${m.banks} 件・支店 ${m.branches} 件）`;
  }).catch(() => { $("data-date").textContent = "不明"; });
}

function switchMode(mode) {
  state.mode = mode;
  $("tab-forward").classList.toggle("active", mode === "forward");
  $("tab-reverse").classList.toggle("active", mode === "reverse");
  $("panel-forward").classList.toggle("hidden", mode !== "forward");
  $("panel-reverse").classList.toggle("hidden", mode !== "reverse");
  resultsEl().innerHTML = "";
  statusEl().textContent = "";
  if (mode === "reverse" && normDigits($("code-query").value)) reverseSearch();
  if (mode === "forward" && state.selectedBank) forwardSearch();
}

document.addEventListener("DOMContentLoaded", init);
