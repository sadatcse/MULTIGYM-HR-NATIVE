import { colors } from './theme';

// HR letter helpers for "My Letters": type labels/icons, status colors and
// the printable HTML (used by expo-print for Print and Share PDF). The HTML
// mirrors the web dashboard's letter layout.

export const LETTER_TYPES = {
  appointment: { en: 'Appointment Letter', icon: 'briefcase', color: colors.green },
  confirmation: { en: 'Confirmation Letter', icon: 'checkmark-circle', color: colors.blue },
  promotion: { en: 'Promotion Letter', icon: 'trending-up', color: colors.amber },
  transfer: { en: 'Transfer Letter', icon: 'swap-horizontal', color: colors.cyan },
  promotion_transfer: { en: 'Promotion & Transfer', icon: 'ribbon', color: colors.purple },
  salary_revision: { en: 'Salary Revision', icon: 'cash', color: colors.green },
  increment: { en: 'Increment Letter', icon: 'trending-up', color: colors.green },
  warning: { en: 'Warning Letter', icon: 'warning', color: colors.red },
  show_cause: { en: 'Show Cause Notice', icon: 'help-circle', color: colors.amber },
  appreciation: { en: 'Appreciation Letter', icon: 'star', color: colors.gold },
  resignation_acceptance: { en: 'Resignation Acceptance', icon: 'log-out', color: colors.slate },
  experience_certificate: { en: 'Experience Certificate', icon: 'medal', color: colors.blue },
  relieving: { en: 'Relieving Letter', icon: 'checkmark-done', color: colors.cyan },
  asset_receive: { en: 'Asset Receive Letter', icon: 'cube', color: colors.purple },
  asset_return: { en: 'Asset Return Letter', icon: 'return-down-back', color: colors.cyan },
  employee_info: { en: 'Employee Information Letter', icon: 'person', color: colors.blue },
  handover: { en: 'Handover Document', icon: 'swap-horizontal', color: colors.amber },
  no_dues: { en: 'No Dues Certificate', icon: 'shield-checkmark', color: colors.green },
};

export const letterType = (key) => LETTER_TYPES[key] || { en: String(key || 'HR Letter').replace(/_/g, ' '), icon: 'document-text', color: colors.gold };

export const letterStatus = (s) =>
  s === 'cancelled' ? { label: 'Cancelled', color: colors.red } : s === 'draft' ? { label: 'Draft', color: colors.amber } : { label: 'Issued', color: colors.green };

export const pdfFileName = (letter) => {
  const meta = letter?.contentSnapshot?.letterMeta || {};
  const no = String(letter?.letterNumber || meta.letterNumber || 'letter').replace(/[/\\\s]+/g, '-');
  return letter?.fileName || `${meta.letterType || 'letter'}_${no}${letter?.version > 1 ? `_v${letter.version}` : ''}.pdf`;
};

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const FONT = "'Hind Siliguri', 'Noto Sans Bengali', 'Bangla Sangam MN', 'Kohinoor Bangla', sans-serif";
const ACK_TEXT = 'আমি উপরোক্ত সকল শর্তাবলী মনোযোগসহকারে পড়েছি, বুঝেছি এবং স্বেচ্ছায় মেনে নিয়ে এই পত্রের অনুলিপি গ্রহণ করলাম।';

// Signers in rows of up to three columns (copy of Next Js
// src/components/letters/signerLayout.js). One signer sits on the right, two
// left and right, three left / center / right, unless a position was fixed.
const SIGN_COLS = ['left', 'center', 'right'];
const AUTO_COLS = { 1: ['right'], 2: ['left', 'right'], 3: ['left', 'center', 'right'] };

export function signersOf(sig = {}) {
  if (Array.isArray(sig.people)) return sig.people;
  const i = sig.issuedBy || {};
  const a = sig.approvedBy || {};
  const lines = (arr) => arr.filter((l) => l && (typeof l === 'string' ? l.trim() : l.text)).map((l) => (typeof l === 'string' ? { text: l } : l));
  return [
    { name: i.name, lines: lines([i.designation, i.title, a.company]), position: 'left' },
    { name: a.name, lines: lines([a.designation, a.company, a.onBehalfOf && { text: a.onBehalfOf, bold: true }]), position: 'right' },
  ].filter((p) => p.name || p.lines.length);
}

export function signerRows(people = []) {
  const rows = [];
  for (let i = 0; i < people.length; i += 3) {
    const row = people.slice(i, i + 3);
    const taken = new Set();
    const placed = row.map((p) => {
      const col = SIGN_COLS.includes(p.position) && !taken.has(p.position) ? p.position : null;
      if (col) taken.add(col);
      return { person: p, col };
    });
    for (const cell of placed) {
      if (cell.col) continue;
      cell.col = [...(AUTO_COLS[row.length] || []), ...SIGN_COLS].find((c) => !taken.has(c));
      taken.add(cell.col);
    }
    rows.push(placed.sort((a, b) => SIGN_COLS.indexOf(a.col) - SIGN_COLS.indexOf(b.col)));
  }
  return rows;
}

/** Full A4 HTML document for one letter (letter = API object with contentSnapshot). */
export function letterHtml(letter) {
  const s = letter?.contentSnapshot || {};
  const { company = {}, branch, letterMeta = {}, recipient = {}, infoTable = [], sections = [], signatories = {} } = s;
  const version = letter?.version || 1;
  const watermark = letter?.status === 'cancelled' ? 'CANCELLED' : letter?.status === 'draft' ? 'DRAFT' : '';
  const contact = [
    company.address && `ঠিকানা: ${esc(company.address)}`,
    company.phone && `ফোন: ${esc(company.phone)}`,
    company.email && `ইমেইল: ${esc(company.email)}`,
  ].filter(Boolean);

  const info = infoTable.length
    ? `<h3>১। প্রয়োজনীয় তথ্য বিবরণী</h3><table>${infoTable.map((r) => `<tr><th>${esc(r.labelBangla)}</th><td>${esc(r.value)}</td></tr>`).join('')}</table>`
    : '';
  const body = sections
    .map(
      (sec) => `<section><h3>${sec.sectionNumber ? `${esc(sec.sectionNumber)}। ` : ''}${esc(sec.titleBangla)}${sec.titleEnglish ? ` (${esc(sec.titleEnglish)})` : ''}</h3>
${sec.introText ? `<p class="j">${esc(sec.introText)}</p>` : ''}
${sec.details ? `<p class="j" style="white-space:pre-line">${esc(sec.details)}</p>` : ''}
${(sec.clauses || []).map((c) => `<p class="j clause">${esc(c)}</p>`).join('')}</section>`,
    )
    .join('');
  const ack =
    s.acknowledgementRequired !== false
      ? `<div class="ack avoid"><h4>কর্মকর্তা/কর্মচারীর সম্মতি ও প্রাপ্তি স্বীকার</h4><p class="it">“${esc(s.acknowledgementText || ACK_TEXT)}”</p>
<div class="grid"><div><span>স্বাক্ষর</span><div class="line"></div></div><div><span>তারিখ</span><div class="line"></div></div>
<div><span>নাম</span><b>${esc(recipient.name)}</b></div><div><span>Employee ID</span><b>${esc(recipient.employeeId || '—')}</b></div></div></div>`
      : '';
  const copy = signatories.copyTo?.length
    ? `<div class="copy avoid"><b>অবগতি ও প্রয়োজনীয় কার্যার্থে অনুলিপি প্রেরণ করা হলোঃ</b><ol>${signatories.copyTo.map((c) => `<li>${esc(c)}</li>`).join('')}<li>ব্যক্তিগত নথি / অফিস কপি</li></ol></div>`
    : '';

  return `<!doctype html><html lang="bn"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(letterMeta.titleBangla || 'HR Letter')} - ${esc(letterMeta.letterNumber)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap" />
<style>
  @page { size: A4; margin: 14mm 16mm 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: ${FONT}; color: #111827; font-size: 10.5pt; line-height: 1.6; -webkit-print-color-adjust: exact; }
  p { margin: 0; }
  .wm { position: fixed; top: 40%; left: 0; right: 0; text-align: center; transform: rotate(-30deg); font: 800 80pt/1 sans-serif; color: rgba(220,38,38,.09); letter-spacing: 6pt; z-index: 0; }
  .head { display: flex; align-items: center; gap: 12pt; padding-bottom: 8pt; border-bottom: 2.5pt solid #111827; box-shadow: 0 3pt 0 -1.8pt #E6BB60; }
  .head img { height: 44pt; max-width: 110pt; object-fit: contain; }
  .brand { flex: 1; } .brand .n { font: 800 16pt/1.15 sans-serif; text-transform: uppercase; } .brand .t { font-size: 8.5pt; color: #475569; font-weight: 600; }
  .contact { text-align: right; font-size: 7.8pt; color: #475569; line-height: 1.45; }
  .branch { text-align: center; font-size: 8pt; color: #64748b; margin-top: 9pt; }
  .title { text-align: center; margin: 15pt 0 11pt; } .title span { display: inline-block; border: 1.4pt solid #0f172a; border-radius: 3pt; padding: 3pt 16pt; font-size: 13.5pt; font-weight: 700; background: #f8fafc; }
  .title small { display: block; font-size: 8pt; letter-spacing: 1.6pt; text-transform: uppercase; color: #64748b; margin-top: 4pt; }
  .meta { display: flex; justify-content: space-between; font-weight: 600; font-size: 9.8pt; padding: 5pt 0; border-top: .8pt solid #e2e8f0; border-bottom: .8pt solid #e2e8f0; }
  .subject { margin: 11pt 0; font-weight: 700; font-size: 10.8pt; }
  h3 { font-size: 10.8pt; margin: 12pt 0 5pt; text-decoration: underline; text-underline-offset: 3pt; }
  table { width: 100%; border-collapse: collapse; font-size: 9.8pt; }
  th, td { border: .8pt solid #cbd5e1; padding: 3.6pt 7pt; text-align: left; vertical-align: top; }
  th { width: 38%; background: #f1f5f9; font-weight: 600; color: #334155; } td { font-weight: 600; }
  tr, .avoid, .clause { page-break-inside: avoid; break-inside: avoid; }
  .j { text-align: justify; } .clause { margin-bottom: 2.5pt; padding-left: 4pt; }
  .ack { margin-top: 16pt; border: .9pt solid #cbd5e1; border-radius: 4pt; padding: 9pt 11pt; background: #fafafa; }
  .ack h4 { margin: 0 0 3pt; font-size: 10pt; } .it { font-style: italic; font-size: 9pt; color: #475569; }
  .grid { display: flex; flex-wrap: wrap; margin-top: 8pt; font-size: 9pt; } .grid > div { width: 50%; padding: 3pt 9pt 3pt 0; }
  .grid span { display: block; font-size: 8pt; color: #64748b; } .line { border-bottom: .9pt dotted #64748b; height: 15pt; }
  .signs { margin-top: 34pt; font-size: 9.4pt; line-height: 1.45; }
  .srow { display: flex; } .srow + .srow { margin-top: 30pt; }
  .sign { width: 33.33%; padding-right: 12pt; } .sign.center { text-align: center; padding: 0 6pt; } .sign.right { text-align: right; padding: 0 0 0 12pt; }
  .sign .l { border-top: .9pt solid #0f172a; width: 80%; margin-bottom: 4pt; } .sign.center .l { margin: 0 auto 4pt; } .sign.right .l { margin-left: auto; }
  .sign b { display: block; font-size: 10.2pt; } .sign span { display: block; } .sign span.b { font-weight: 700; color: #0f172a; }
  .copy { margin-top: 18pt; padding-top: 7pt; border-top: .8pt solid #e2e8f0; font-size: 8.4pt; color: #475569; } .copy ol { margin: 2pt 0 0; padding-left: 15pt; }
  .foot { margin-top: 18pt; padding-top: 6pt; border-top: 1.2pt solid #E6BB60; display: flex; justify-content: space-between; font-size: 7.4pt; color: #64748b; }
  .content { position: relative; z-index: 1; }
  .cert .content { border: 3.6pt double #b8860b; padding: 12pt 16pt; }
  .cert .title span { border: 0; background: none; font-size: 22pt; color: #8a6a1f; }
</style></head><body class="${letterMeta.documentKind === 'certificate' ? 'cert' : ''}">
${watermark ? `<div class="wm">${watermark}</div>` : ''}
<div class="content">
<div class="head">${company.logo ? `<img src="${esc(company.logo)}" />` : ''}<div class="brand"><div class="n">${esc(company.name)}</div><div class="t">${esc(company.brands || company.tagline)}</div></div>${contact.length ? `<div class="contact">${contact.join('<br/>')}</div>` : ''}</div>
${branch?.name ? `<div class="branch">শাখা: ${esc(branch.name)}${branch.address ? ` • ${esc(branch.address)}` : ''}${branch.phone ? ` • ফোন: ${esc(branch.phone)}` : ''}</div>` : ''}
<div class="title"><span>${esc(letterMeta.titleBangla)}</span>${letterMeta.titleEnglish ? `<small>${esc(letterMeta.titleEnglish)}</small>` : ''}</div>
<div class="meta"><div>স্মারক নং: <b>${esc(letterMeta.letterNumber)}</b>${version > 1 ? ` <span style="color:#b45309;font-size:8pt">(সংশোধিত সংস্করণ v${version})</span>` : ''}</div>${letterMeta.showDate !== false ? `<div>তারিখ: <b>${esc(letterMeta.letterDateDisplay || letterMeta.letterDate)}</b></div>` : ''}</div>
${letterMeta.subject ? `<p class="subject">${esc(letterMeta.subject)}</p>` : ''}
${info}${body}${ack}
<div class="signs">${signerRows(signersOf(signatories))
  .map((row) => {
    // Empty columns keep each signer in its own column.
    const cells = SIGN_COLS.map((col) => {
      const cell = row.find((c) => c.col === col);
      if (!cell) return `<div class="sign ${col}"></div>`;
      const p = cell.person;
      return `<div class="sign ${col}"><div class="l"></div>${p.name ? `<b>${esc(p.name)}</b>` : ''}${(p.lines || []).map((l) => `<span${l.bold ? ' class="b"' : ''}>${esc(l.text)}</span>`).join('')}</div>`;
    });
    return `<div class="srow avoid">${cells.join('')}</div>`;
  })
  .join('')}</div>
${copy}
<div class="foot"><span>${esc([company.name, company.address].filter(Boolean).join(' • '))}</span><span>Ref: ${esc(letterMeta.letterNumber)}${version > 1 ? ` · v${version}` : ''}</span></div>
</div></body></html>`;
}
