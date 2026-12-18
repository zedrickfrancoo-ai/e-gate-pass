/* ===== firebase-config ===== */
/* ===== SHARED DATABASE (Firebase Firestore) =====
   Paste your Firebase web-app settings below. Leave apiKey empty to run on this device only. */
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAF0CQLUSleKhCplEJk0wQRVMfHRIFIy9o',
  authDomain: 'e-passnpitf.firebaseapp.com',
  projectId: 'e-passnpitf',
  storageBucket: 'e-passnpitf.firebasestorage.app',
  messagingSenderId: '122323882721',
  appId: '1:122323882721:web:56e5769cb5663c217edda0',
};
async function openDb() {
  if (!FIREBASE_CONFIG.apiKey || !window.firebase) return null;
  try {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    return firebase.firestore();
  } catch (e) {
    console.error(e);
    return null;
  }
}


/* ===== core ===== */
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const itx = (p, max) => {
  const a = (p.items || []).map((i) =>
    ((i.q || '') + ' ' + (i.u || '') + ' ' + (i.d || '')).replace(/\s+/g, ' ').trim(),
  );
  const m = max || 99;
  return a.length > m ? a.slice(0, m).join('; ') + '; +' + (a.length - m) + ' more' : a.join('; ');
};
const today = () => {
    const d = new Date();
    return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  },
  now = () => new Date().toLocaleString('en-PH');
function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.style.display = 'block';
  clearTimeout(t._h);
  t._h = setTimeout(() => (t.style.display = 'none'), 2800);
}
const domOf = () => ((D.cfg && D.cfg.domain) || 'demo.local').toLowerCase();
const okDomain = (e) => /^[^@\s]+@[^@\s]+$/.test(e) && e.toLowerCase().endsWith('@' + domOf());
const deptNames = () =>
  [
    ...new Set(
      D.users
        .filter((u) => u.role === 'Approver' && u.active)
        .map((u) => u.dept)
        .concat(U ? [U.dept] : []),
    ),
  ].sort();
const deptOpts = (cur) =>
  deptNames()
    .map((d) => '<option' + (d === cur ? ' selected' : '') + '>' + esc(d) + '</option>')
    .join('');

/* ===== integrity ===== */
/* checksum (detects accidental damage / outside edits) */
const h53 = (s) => {
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0, c; i < s.length; i++) {
    c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16);
};
const stab = (x) =>
  JSON.stringify(x, (k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.keys(v)
          .sort()
          .reduce((a, b) => ((a[b] = v[b]), a), {})
      : v,
  );
const seal = (p) => {
  delete p.sum;
  p.sum = h53(stab(p));
};
const okSum = (p) => {
  const c = { ...p };
  delete c.sum;
  return p.sum === h53(stab(c));
};

/* ===== storage ===== */
/* storage adapter: IT can replace load/save with calls to a company database or API */
const SCHEMA = 2,
  KEY = 'nestle_egp_v2';
const Store = {
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && d.schema && d.passes && d.users) return d;
    } catch (e) {}
    return seed();
  },
  save(d) {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
      return true;
    } catch (e) {
      return false;
    }
  },
};
const U0 = (email, name, role, dept, title) => ({ email, name, role, dept, title, active: true });
function seed() {
  return {
    schema: SCHEMA,
    seq: {},
    changes: 0,
    lastBackup: null,
    admin: [],
    passes: [],
    users: [
      U0('maria.santos@demo.local', 'Maria Santos', 'Requester', 'Production', 'Staff'),
      U0('juan.delacruz@demo.local', 'Juan Dela Cruz', 'Requester', 'Warehouse', 'Staff'),
      U0('ana.reyes@demo.local', 'Ana Reyes', 'Approver', 'Production', 'Department Head'),
      U0('pedro.garcia@demo.local', 'Pedro Garcia', 'Approver', 'Production', 'OIC'),
      U0('liza.cruz@demo.local', 'Liza Cruz', 'Approver', 'Warehouse', 'Department Head'),
      U0('ramon.torres@demo.local', 'Ramon Torres', 'Security', 'Gate', 'Security Guard'),
      U0('admin@demo.local', 'Records Admin', 'Admin', 'Admin', 'System Administrator'),
    ],
  };
}
let D = Store.load(),
  U = null,
  S = { tab: 'home', view: null, q: '', res: null };
try {
  const e = sessionStorage.getItem('egp_u');
  U = D.users.find((u) => u.email === e && u.active) || null;
} catch (e) {}
try {
  navigator.storage && navigator.storage.persist && navigator.storage.persist();
} catch (e) {}
const commit = () => {
  D.changes++;
  if (!Store.save(D)) toast('Could not save: storage is full or blocked.');
};
const adminLog = (a) => D.admin.push({ t: now(), ts: Date.now(), w: U.name, a });

/* ===== rules ===== */
/* rules */
const canApprove = (p) =>
  !!U &&
  U.role === 'Approver' &&
  p.dept === U.dept &&
  p.byId !== U.email &&
  p.status === 'Pending' &&
  (!p.ap || p.ap === U.email);
const canView = (p) =>
  U.role === 'Admin' ||
  U.role === 'Security' ||
  p.byId === U.email ||
  (U.role === 'Approver' && p.dept === U.dept);
const vis = () => D.passes.filter(canView);
const allowed = (a, p) =>
  ({
    approve: canApprove(p),
    reject: canApprove(p),
    release: U.role === 'Security' && p.status === 'Approved',
    return: U.role === 'Security' && p.status === 'Released' && p.rt === 'For return',
    void: U.role === 'Admin' && p.status !== 'Voided' && p.status !== 'Closed',
  })[a];
const overdue = (p) =>
  p.status === 'Released' &&
  p.rt === 'For return' &&
  p.rd &&
  p.rd < addDays(today(), -((D.cfg && D.cfg.grace) || 0));
const amt = (p) => p.items.reduce((s, i) => s + (+i.a || 0), 0);
const net = (p) =>
  p.gr !== '' && p.ta !== '' && p.gr != null && p.ta != null ? +p.gr - +p.ta : '';
const nextNo = () => {
  const y = new Date().getFullYear();
  let m = D.seq[y] || 0;
  D.passes.forEach((p) => {
    const x = String(p.id).match(/-(\d{4})-(\d{5})$/);
    if (x && +x[1] === y && +x[2] > m) m = +x[2];
  });
  D.seq[y] = m + 1;
  return ((D.cfg && D.cfg.prefix) || 'TNN') + '-' + y + '-' + String(m + 1).padStart(5, '0');
};
const TABS = {
  Requester: [
    ['home', 'Home'],
    ['new', 'New pass'],
    ['mine', 'My passes'],
  ],
  Approver: [
    ['home', 'Home'],
    ['appr', 'Approvals'],
    ['all', 'Department passes'],
  ],
  Security: [
    ['home', 'Home'],
    ['gate', 'Gate check'],
    ['all', 'All passes'],
  ],
  Admin: [
    ['home', 'Home'],
    ['recs', 'Records & reports'],
    ['users', 'Users'],
    ['safe', 'Backup & integrity'],
  ],
};
const LEAF =
  '<svg class="lf" viewBox="0 0 240 160" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="170" cy="110" rx="40" ry="22"/><ellipse cx="170" cy="110" rx="62" ry="34"/><ellipse cx="170" cy="110" rx="86" ry="46"/><ellipse cx="170" cy="110" rx="112" ry="58"/></g><g fill="currentColor"><circle cx="150" cy="104" r="7"/><circle cx="178" cy="100" r="6"/><circle cx="196" cy="112" r="5"/></g></svg>';
function loginView() {
  $('#who').innerHTML = '';
  $('#tabs').innerHTML = '';
  $('#main').innerHTML =
    `<div class="lg"><div class="lg-b">${LEAF}<h2>Every item that leaves Tanauan, on record.</h2><p>Request, approve, release and track gate passes in one place.</p></div>
 <div class="lg-f"><h2>Sign in</h2><label>Company email<input id="em" type="email" autocomplete="username" placeholder="name@${esc(domOf())}"></label><label style="margin-top:10px">Password<input id="pw" type="password" autocomplete="current-password"></label><div class="row"><button class="btn" data-a="login">Sign in</button></div>
 <p class="note" style="margin:24px 0 4px">Sign in with your company email address (@${esc(domOf())}) and your personal password. Personal email accounts are not accepted.</p></div></div>`;
}

const G = { Pending: '○', Approved: '✓', Released: '→', Closed: '●', Rejected: '✕', Voided: '⊘' };
function chip(p) {
  return `<span class="chip ${p.status}">${G[p.status]} ${p.status}</span> <span class="chip ${p.rt === 'For return' ? 'FR' : 'NR'}">${p.rt === 'For return' ? '↺ ' : ''}${p.rt}</span>${overdue(p) ? ' <span class="chip Overdue">! Overdue</span>' : ''}${p.hv ? ' <span class="chip">₱ High value</span>' : ''}`;
}
function tbl(a) {
  return a.length
    ? `<div class="sc"><table><thead><tr><th>E-Pass No.</th><th>Date</th><th>Requested by</th><th>Transferred to</th><th>Items</th><th>Approved by</th><th>Released by</th><th>Status</th><th></th></tr></thead><tbody>${a.map((p) => `<tr><td><b>${p.id}</b></td><td>${esc(p.day)}</td><td>${esc(p.by)}<br><small>${esc(p.dept)}</small></td><td>${esc(p.to)}</td><td style="min-width:200px">${esc(itx(p, 4)) || '–'}</td><td>${esc(p.approver || lgw(p, /approv/i) || (p.apn && p.status === 'Pending' ? 'Waiting: ' + p.apn : '')) || '–'}</td><td>${esc(lgw(p, /releas/i)) || '–'}</td><td>${chip(p)}</td><td><button class="btn o s np" data-v="${p.id}">Open</button></td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty">No passes to show.</div>';
}
const backupDue = () => {
  const l = D.lastBackup;
  return D.passes.length > 0 && (!l || (Date.now() - l.ts > 7 * 864e5 && D.changes > l.changes));
};

function form() {
  return `<div class="card"><h2>New gate pass</h2>
<div class="g"><label>Department${U.role === 'Requester' ? '<select id="f_dept">' + deptOpts(U.dept) + '</select>' : '<input id="f_dept" value="' + esc(U.dept) + '" readonly>'}</label><div class="apw"><label>Approver (search by name or company email)<input id="f_aps" autocomplete="off" placeholder="Type a name or email, or leave blank for any available approver"></label><input type="hidden" id="f_ap" value=""><div id="apr" class="apr"></div></div><label>Despatched to (company / person)<input id="f_to"></label><label>Destination no.<input id="f_no"></label>
<label>Trucker<input id="f_tr"></label><label>Plate no.<input id="f_pl"></label><label>Order ref. no.<input id="f_on"></label><label>Order ref. date<input id="f_od" type="date"></label></div>
<h3>References</h3><div class="g"><label>Supplier’s inv.<input id="f_inv"></label><label>Waybill<input id="f_way"></label><label>RR no.<input id="f_rr"></label><label>Debit note #<input id="f_db"></label><label>Cash/Check<input id="f_ch"></label><label>Others<input id="f_ot"></label></div>
<h3>Items</h3><div class="sc"><table><thead><tr><th>Description</th><th>Other ref.</th><th>Qty</th><th>Unit</th><th>Amount (₱)</th><th></th></tr></thead><tbody id="items"></tbody></table></div>
<div class="row"><button class="btn o s" data-a="addrow">+ Add item</button></div>
<h3>Truckscale and return</h3><div class="g"><label>Gross (kg)<input id="f_gr" type="number"></label><label>Tare (kg)<input id="f_ta" type="number"></label>
<div><div class="note" style="font-weight:600">Item status</div><div class="seg" role="group" aria-label="For return or not for return"><button type="button" class="seg-b on" data-a="rt0">Not for return</button><button type="button" class="seg-b" data-a="rt1">For return</button></div><input type="hidden" id="f_rt" value="Not for return"></div>
<label id="rdw" style="display:none">Expected return date<input id="f_rd" type="date"></label></div>
<label style="margin-top:12px">Remarks<textarea id="f_rm" rows="2"></textarea></label>
<div class="row"><button class="btn" data-a="submit">Submit for approval</button></div></div>`;
}
function addRow() {
  const r = document.createElement('tr');
  r.innerHTML =
    '<td><input class="d" aria-label="Description"></td><td><input class="r"></td><td><input class="q" type="number" min="0"></td><td><input class="u" placeholder="pcs"></td><td><input class="a" type="number" min="0"></td><td><button class="btn o s" data-a="delrow" aria-label="Remove">×</button></td>';
  $('#items').appendChild(r);
}
function submit() {
  const v = (i) => $('#' + i).value.trim();
  if (!v('f_to')) return toast('Enter who the items go to.');
  {
    const dd = (U.role === 'Requester' && v('f_dept')) || U.dept,
      ap = D.users.find((x) => x.email === v('f_ap'));
    if (v('f_ap') && (!ap || ap.role !== 'Approver' || ap.dept !== dd))
      return toast('Pick an approver from the department you selected.');
  }
  const items = [...document.querySelectorAll('#items tr')]
    .map((r) => ({
      d: r.querySelector('.d').value.trim(),
      r: r.querySelector('.r').value.trim(),
      q: r.querySelector('.q').value,
      u: r.querySelector('.u').value.trim(),
      a: r.querySelector('.a').value,
    }))
    .filter((i) => i.d && i.q);
  if (!items.length) return toast('Add at least one item with a quantity.');
  if (v('f_ap') && (D.users.find((x) => x.email === v('f_ap')) || {}).away)
    return toast('That approver is unavailable. Choose another.');
  if (v('f_gr') && v('f_ta') && +v('f_ta') > +v('f_gr'))
    return toast('Tare cannot be greater than gross.');
  if (v('f_rt') === 'For return' && v('f_rd') < today())
    return toast('Return date cannot be in the past.');
  const fr = v('f_rt') === 'For return';
  if (fr && !v('f_rd')) return toast('Enter the expected return date.');
  const p = {
    id: nextNo(),
    at: now(),
    ts: Date.now(),
    day: today(),
    dept: (U.role === 'Requester' && v('f_dept')) || U.dept,
    to: v('f_to'),
    no: v('f_no'),
    tr: v('f_tr'),
    pl: v('f_pl').toUpperCase(),
    on: v('f_on'),
    od: v('f_od'),
    refs: {
      'Supplier’s inv.': v('f_inv'),
      Waybill: v('f_way'),
      'RR no.': v('f_rr'),
      'Debit note #': v('f_db'),
      'Cash/Check': v('f_ch'),
      Others: v('f_ot'),
    },
    items,
    gr: v('f_gr'),
    ta: v('f_ta'),
    rt: fr ? 'For return' : 'Not for return',
    rd: fr ? v('f_rd') : '',
    rm: v('f_rm'),
    by: U.name,
    byId: U.email,
    ap: v('f_ap'),
    apn: apName(v('f_ap')),
    status: 'Pending',
    log: [
      {
        t: now(),
        ts: Date.now(),
        w: U.name,
        a: 'Submitted',
        n: v('f_ap') ? 'Sent to ' + apName(v('f_ap')) : '',
      },
    ],
  };
  p.hv = amt(p) >= ((D.cfg && D.cfg.hv) ?? 50000) && amt(p) > 0;
  seal(p);
  D.passes.unshift(p);
  if (U.role === 'Requester' && p.dept !== U.dept) U.dept = p.dept;
  commit();
  S.view = p.id;
  render();
  toast('Submitted as ' + p.id + '. Waiting for the head or OIC.');
}
function list(tab) {
  let a = vis();
  if (tab === 'mine') a = D.passes.filter((p) => p.byId === U.email && !isFinished(p));
  if (tab === 'hist')
    a = (U.role === 'Requester' ? D.passes.filter((p) => p.byId === U.email) : a).filter(isFinished);
  if (tab === 'appr') a = D.passes.filter(canApprove);
  a = a.filter(stf);
  if (S.q) a = a.filter((p) => JSON.stringify(p).toLowerCase().includes(S.q.toLowerCase()));
  const h = {
    mine: 'My passes',
    hist: 'History',
    appr: 'Waiting for your approval',
    all: U.role === 'Approver' ? 'Department passes' : 'All passes',
  }[tab];
  return `<div class="card"><h2>${h}</h2>${S.st ? `<p class="note">Filter: <b>${esc(S.st)}</b> <button class="see" data-a="clrf">Clear filter</button></p>` : ''}${true ? `<input id="q" placeholder="Search by E-Pass No., item, name, destination" value="${esc(S.q)}" aria-label="Search">` : ''}${tbl(a)}</div>`;
}
function gate() {
  const w = D.passes.filter(
    (p) => p.status === 'Approved' || (p.status === 'Released' && p.rt === 'For return'),
  );
  return `<div class="card"><h2>Gate check</h2><div class="row" style="margin-top:0"><input id="gid" placeholder="Enter or scan the E-Pass No., e.g. TNN-2026-00001" style="flex:1;min-width:220px"><button class="btn" data-a="find">Find pass</button><button class="btn o" data-a="scan">Scan QR</button></div><video id="cam" playsinline style="display:none;width:100%;max-width:360px;border-radius:12px;margin-top:10px"></video></div><div class="card"><h2>Approved, or out on loan</h2>${tbl(w)}</div>`;
}
function steps(p) {
  const L = ['Submitted', 'Approved', 'Released'];
  if (p.rt === 'For return') L.push('Returned');
  if (p.status === 'Rejected' || p.status === 'Voided')
    return `<p class="chip ${p.status}">${p.status === 'Rejected' ? 'Rejected by the approver' : 'Voided or cancelled'}</p>`;
  const n = { Pending: 1, Approved: 2, Released: 3, Closed: L.length }[p.status];
  return `<div class="steps">${L.map((s, i) => `<div class="st ${i < n ? 'd' : i === n ? 'c' : ''}"><i>${i < n ? '✓' : i + 1}</i>${s}</div>`).join('')}</div>`;
}
function detail(p) {
  if (!p || !canView(p))
    return '<div class="empty">Pass not found, or you don’t have access to it.</div>';
  let act = '';
  if (canApprove(p))
    act = `<label>Note (required to reject, or to approve a high-value pass)<textarea id="note" rows="2"></textarea></label><div class="row"><button class="btn ok" data-a="approve">Approve</button><button class="btn bad" data-a="reject">Reject</button></div>`;
  else if (allowed('release', p))
    act = `<p class="note">Check that the items and quantities on the truck match this pass, then release.</p><label>Gate note (optional)<textarea id="note" rows="2"></textarea></label><div class="row"><button class="btn ok" data-a="release">Release at gate</button></div>`;
  else if (allowed('return', p))
    act = `<label>Return note, e.g. partial or damaged (optional)<textarea id="note" rows="2"></textarea></label><div class="row"><button class="btn ok" data-a="return">Mark as returned</button></div>`;
  if (allowed('void', p))
    act += `<h3>Admin</h3><label>Reason for voiding (required)<textarea id="note" rows="2"></textarea></label><div class="row"><button class="btn bad" data-a="void">Void this pass</button></div>`;
  const tot = amt(p);
  return `<div class="np row" style="margin:0 0 12px"><button class="btn o" data-a="back">← Back</button><button class="btn" data-a="pdf">Download PDF</button><button class="btn o" data-a="print">Print</button>${p.byId === U.email ? '<button class="btn o" data-a="dup">Copy to new pass</button>' : ''}${p.byId === U.email && p.status === 'Pending' ? '<button class="btn bad" data-a="cancel">Cancel request</button>' : ''}</div>
 <div class="card pa"><div class="top"><div><div class="note">Electronic Gate Pass · Despatched at Tanauan Factory</div><div class="note" style="margin-top:6px">E-Pass No.</div><div class="no">${p.id}</div><div style="margin-top:6px">${chip(p)}</div></div><div><div id="qr"></div><div class="note" style="text-align:center;font-size:11px;margin-top:4px">Scan at the gate</div></div></div>
 ${steps(p)}
 <div class="kv" style="margin-top:14px"><div><b>Date filed</b>${esc(p.at)}</div><div><b>Prepared by</b>${esc(p.by)}</div><div><b>Department</b>${esc(p.dept) || '–'}</div><div><b>Despatched to</b>${esc(p.to)}</div><div><b>Destination no.</b>${esc(p.no) || '–'}</div><div><b>Trucker</b>${esc(p.tr) || '–'}</div><div><b>Plate no.</b>${esc(p.pl) || '–'}</div><div><b>Order ref.</b>${esc(p.on) || '–'} ${esc(p.od)}</div><div><b>Assigned approver</b>${esc(p.apn || 'Any available approver')}</div><div><b>Item status</b>${p.rt}${p.rt === 'For return' ? ' · back by ' + esc(p.rd) : ''}</div></div>
 <h3>References</h3><div class="kv">${Object.entries(p.refs)
   .map(([k, v]) => `<div><b>${k}</b>${esc(v) || '–'}</div>`)
   .join('')}</div>
 <h3>Despatch information</h3><div class="sc"><table><thead><tr><th>#</th><th>Description</th><th>Other ref.</th><th>Qty</th><th>Unit</th><th>Amount (₱)</th></tr></thead><tbody>${p.items.map((i, n) => `<tr><td>${n + 1}</td><td>${esc(i.d)}</td><td>${esc(i.r)}</td><td>${esc(i.q)}</td><td>${esc(i.u)}</td><td>${i.a ? Number(i.a).toLocaleString() : ''}</td></tr>`).join('')}<tr><td></td><td colspan="4"><b>Totals</b></td><td><b>${tot ? tot.toLocaleString() : ''}</b></td></tr></tbody></table></div>
 <div class="kv" style="margin-top:10px"><div><b>Gross (kg)</b>${esc(p.gr) || '–'}</div><div><b>Tare (kg)</b>${esc(p.ta) || '–'}</div><div><b>Net (kg)</b>${net(p)}</div></div>
 <h3>Remarks</h3><div>${esc(p.rm) || '–'}</div>
 <h3>Approval trail</h3><ul class="log">${p.log.map((l) => `<li>${esc(l.t)} · ${esc(l.w)} · ${esc(l.a)}${l.n ? ' – ' + esc(l.n) : ''}</li>`).join('')}</ul>
 <div class="sig"><div><b class="sn">${sigApprover(p)}</b><span class="sl">Approved by (Head / OIC)</span>${sigDate(p, 'a')}</div><div><b class="sn">${sigReceiver(p)}</b><span class="sl">Received above articles in good order and condition – Name, signature, date</span>${sigDate(p, 'r')}</div></div>
 ${U.role === 'Admin' ? `<p class="note np" style="margin-top:12px">Record check: ${okSum(p) ? '<b style="color:var(--ok)">intact</b>' : '<b style="color:var(--bad)">does not match its checksum</b>'}</p>` : ''}</div>
 ${act ? `<div class="card np">${act}</div>` : ''}${reassignCard(p)}`;
}
function act(a) {
  const p = D.passes.find((x) => x.id === S.view);
  if (!p || !U || !allowed(a, p)) return toast('Not allowed: this action needs a different role.');
  const n = ($('#note') || {}).value || '';
  if ((a === 'reject' || a === 'void' || (a === 'approve' && p.hv)) && !n.trim())
    return toast(
      a === 'approve' ? 'High-value pass: add an approval note first.' : 'Add a note first.',
    );
  if (a === 'approve') {
    p.status = 'Approved';
    p.approver = U.name + ', ' + U.title;
  } else if (a === 'reject') p.status = 'Rejected';
  else if (a === 'release') p.status = 'Released';
  else if (a === 'return') p.status = 'Closed';
  else {
    p.status = 'Voided';
    adminLog('Voided ' + p.id);
  }
  p.log.push({
    t: now(),
    ts: Date.now(),
    w: U.name + ' (' + U.title + ')',
    a: {
      approve: 'Approved',
      reject: 'Rejected',
      release: 'Released at gate',
      return: 'Marked returned',
      void: 'Voided',
    }[a],
    n: n.trim(),
  });
  seal(p);
  commit();
  render();
  toast('Done.');
}

/* ===== records ===== */
/* admin: records, export */
function filt() {
  const g = (i) => ($('#rf_' + i) || {}).value || '',
    q = g('q').toLowerCase();
  return D.passes.filter(
    (p) =>
      (!g('from') || p.day >= g('from')) &&
      (!g('to') || p.day <= g('to')) &&
      (!g('dept') || p.dept === g('dept')) &&
      (!g('st') || p.status === g('st')) &&
      (!g('rt') || p.rt === g('rt')) &&
      (!q ||
        JSON.stringify([p.id, p.to, p.by, p.items, p.refs, p.tr, p.pl]).toLowerCase().includes(q)),
  );
}
function recs() {
  const ds = [...new Set(D.passes.map((p) => p.dept))];
  return `<div class="card pa"><div class="top"><h2>Records &amp; reports</h2><div class="row np" style="margin:0"><button class="btn" data-a="csv">Export CSV (opens in Excel)</button><button class="btn o" data-a="pdf">Download PDF</button><button class="btn o" data-a="print">Print report</button></div></div>
 <div class="g np"><label>From<input id="rf_from" type="date"></label><label>To<input id="rf_to" type="date"></label><label>Department<select id="rf_dept"><option value="">All</option>${ds.map((d) => `<option>${esc(d)}</option>`).join('')}</select></label>
 <label>Status<select id="rf_st"><option value="">All</option>${['Pending', 'Approved', 'Rejected', 'Released', 'Closed', 'Voided'].map((s) => `<option>${s}</option>`).join('')}</select></label>
 <label>Item status<select id="rf_rt"><option value="">All</option><option>For return</option><option>Not for return</option></select></label><label>Search<input id="rf_q" placeholder="E-Pass No., name, item…"></label></div><div id="rt" style="margin-top:12px"></div></div>`;
}
function fillRecs() {
  const a = filt();
  $('#rt').innerHTML =
    `<p class="note">${a.length} record(s) · total declared value ₱${a.reduce((s, p) => s + amt(p), 0).toLocaleString()}</p>` +
    tbl(a);
}
function csv(a) {
  const H = [
    'E-Pass No.',
    'Date filed',
    'Department',
    'Requested by',
    'Despatched to',
    'Destination no.',
    'Trucker',
    'Plate no.',
    'Order ref.',
    'Item status',
    'Expected return',
    'Status',
    'Approved by',
    'Items',
    'Total value (PHP)',
    'Gross kg',
    'Tare kg',
    'Net kg',
    'Remarks',
  ];
  const q = (v) => {
    v = String(v == null ? '' : v);
    if (/^[=+\-@]/.test(v)) v = "'" + v;
    return '"' + v.replace(/"/g, '""') + '"';
  };
  return (
    '\ufeff' +
    [
      H,
      ...a.map((p) => [
        p.id,
        p.at,
        p.dept,
        p.by,
        p.to,
        p.no,
        p.tr,
        p.pl,
        p.on,
        p.rt,
        p.rd,
        p.status,
        p.approver || '',
        p.items.map((i) => (i.d + ' x' + i.q + ' ' + i.u).trim()).join('; '),
        amt(p),
        p.gr,
        p.ta,
        net(p),
        p.rm,
      ]),
    ]
      .map((r) => r.map(q).join(','))
      .join('\r\n')
  );
}


/* ===== users-backup ===== */
/* admin: users, backup */
function users() {
  return `<div class="card"><h2>Who can use the system</h2><div class="sc"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Title</th><th>Access</th><th></th></tr></thead><tbody>${D.users.map((u, i) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.role}</td><td>${esc(u.dept)}</td><td>${esc(u.title)}</td><td>${u.active ? 'Active' : 'Disabled'}${u.role === 'Approver' ? (u.away ? ' · <b>Away</b>' : ' · Available') : ''}</td><td><button class="btn o s" data-eu="${i}">Edit</button> ${u.email === U.email ? '' : `<button class="btn o s" data-rp="${i}">Set temp password</button> <button class="btn o s" data-u="${i}">${u.active ? 'Disable' : 'Enable'}</button>${u.role === 'Approver' ? ` <button class="btn o s" data-aw="${i}">${u.away ? 'Mark available' : 'Mark away'}</button>` : ''}`}</td></tr>`).join('')}</tbody></table></div></div>
 <div class="card"><h2>Add a person</h2><div class="g"><label>Full name<input id="n_name"></label><label>Company email<input id="n_em" type="email"></label><label>Role<select id="n_role"><option>Requester</option><option>Approver</option><option>Security</option><option>Admin</option></select></label><label>Department<input id="n_dept"></label><label>Title<input id="n_title" placeholder="e.g. Department Head, OIC"></label><label>Temporary password<input id="n_pw" type="text" placeholder="They change it at first sign-in"></label></div><div class="row"><button class="btn" data-a="adduser">Add person</button></div></div>
 <div class="card"><h2>Admin activity</h2>${
   D.admin.length
     ? `<ul class="log">${D.admin
         .slice(-10)
         .reverse()
         .map((l) => `<li>${esc(l.t)} · ${esc(l.w)} · ${esc(l.a)}</li>`)
         .join('')}</ul>`
     : '<span class="note">Nothing yet.</span>'
 }</div>`;
}
function safe() {
  const l = D.lastBackup;
  return `${backupDue() ? '<div class="card warnb">Backup due: records have changed since the last backup. Save a backup file now.</div>' : ''}
 <div class="card"><h2>Backup</h2><p class="note">Last backup: ${l ? esc(l.at) + ' (' + l.n + ' records)' : 'never'}.</p><div class="row"><button class="btn" data-a="backup">Save backup file</button></div></div>
 <div class="card"><h2>Restore</h2><p class="note">Choose a backup file. This replaces all current records.</p><input type="file" id="rfile" accept=".json,application/json">${S.res ? `<p>Replace the current ${D.passes.length} record(s) with ${S.res.passes.length} record(s) from the file?</p><div class="row"><button class="btn bad" data-a="restore">Yes, restore</button><button class="btn o" data-a="cancelres">Cancel</button></div>` : ''}</div>
 <div class="card"><h2>Check records</h2><p class="note">Checks every record for damage or outside edits.</p><div class="row"><button class="btn o" data-a="verify">Check all records</button></div><div id="vres"></div></div>`;
}

/* ===== events ===== */
/* events */
document.addEventListener('click', async (e) => {
  const t = e.target.closest(
    '[data-t],[data-v],[data-a],[data-e],[data-u],[data-f],[data-sw],[data-aw]',
  );
  if (!t) return;
  if (t.dataset.e) {
    $('#em').value = t.dataset.e;
    return;
  }
  if (t.dataset.aw) {
    const u = D.users[+t.dataset.aw];
    if (u) {
      u.away = !u.away;
      adminLog((u.away ? 'Marked away: ' : 'Marked available: ') + u.email);
      commit();
      render();
    }
    return;
  }
  if (t.dataset.sw) {
    const d = D.users.find((x) => x.email === t.dataset.sw);
    if (d) {
      U = d;
      S.tab = 'home';
      S.view = null;
      S.st = '';
      S.q = '';
      try {
        sessionStorage.setItem('egp_u', d.email);
      } catch (x) {}
      hidePop();
      render();
    }
    return;
  }
  if (t.dataset.f) {
    S.st = t.dataset.f;
    S.q = '';
    S.view = null;
    S.tab = { Requester: 'mine', Approver: 'all', Security: 'all', Admin: 'recs' }[U.role];
    return render();
  }
  if (t.dataset.t) {
    S.tab = t.dataset.t;
    S.view = null;
    S.st = '';
    S.q = '';
    $('#gs').value = '';
    return render();
  }
  if (t.dataset.v) {
    S.view = t.dataset.v;
    return render();
  }
  if (t.dataset.u) {
    const u = D.users[+t.dataset.u];
    if (u && u.email !== U.email) {
      u.active = !u.active;
      adminLog((u.active ? 'Enabled ' : 'Disabled ') + u.email);
      commit();
      render();
    }
    return;
  }
  const a = t.dataset.a;
  if (a === 'addrow') addRow();
  else if (a === 'delrow') t.closest('tr').remove();
  else if (a === 'rt0' || a === 'rt1') {
    const r = a === 'rt1';
    $('#f_rt').value = r ? 'For return' : 'Not for return';
    document.querySelectorAll('.seg-b').forEach((b) => b.classList.toggle('on', b.dataset.a === a));
    $('#rdw').style.display = r ? 'block' : 'none';
  } else if (a === 'submit') submit();
  else if (a === 'back') {
    S.view = null;
    render();
  } else if (a === 'print') doPrint();
  else if (a === 'pdf') doPdf();
  else if (a === 'find') handleScan($('#gid').value);
  else if (a === 'login') {
    await doLogin();
  } else if (a === 'logout') {
    U = null;
    S.view = null;
    try {
      sessionStorage.removeItem('egp_u');
    } catch (x) {}
    render();
  } else if (a === 'csv') {
    if (
      U.role === 'Admin' &&
      (await dl('EGP-records-' + today() + '.csv', csv(filt()), 'text/csv'))
    )
      toast('Report ready.');
  } else if (a === 'backup') {
    if (U.role !== 'Admin') return;
    if (
      await dl('EGP-backup-' + today() + '.json', JSON.stringify(D, null, 1), 'application/json')
    ) {
      D.lastBackup = {
        ts: Date.now(),
        at: now(),
        ts: Date.now(),
        n: D.passes.length,
        changes: D.changes,
      };
      Store.save(D);
      render();
      toast('Backup saved.');
    }
  } else if (a === 'verify') {
    const bad = D.passes.filter((p) => !okSum(p));
    $('#vres').innerHTML = bad.length
      ? `<p style="color:var(--bad)">${bad.length} record(s) don’t match their checksum: ${bad.map((p) => esc(p.id)).join(', ')}</p>`
      : `<p style="color:var(--ok)">All ${D.passes.length} record(s) are intact.</p>`;
  } else if (a === 'adduser') {
    const v = (i) => $('#n_' + i).value.trim(),
      em = v('em').toLowerCase();
    if (!v('name') || !em.includes('@') || !v('dept'))
      return toast('Enter name, email and department.');
    if (!okDomain(em)) return toast('Use a company email (@' + domOf() + ').');
    if (D.users.some((u) => u.email === em)) return toast('That email already has access.');
    const tp = v('pw');
    if (!pwOk(tp)) return toast(pwMsg);
    const nu = U0(em, v('name'), v('role'), v('dept'), v('title') || v('role')),
      sl = newSalt();
    nu.pw = { s: sl, h: await hashPw(tp, sl) };
    nu.must = true;
    D.users.push(nu);
    adminLog('Added ' + em + ' as ' + v('role'));
    commit();
    render();
    toast('Person added.');
  } else if (a === 'restore' && S.res && U.role === 'Admin') {
    D = S.res;
    S.res = null;
    adminLog('Restored from a backup file');
    Store.save(D);
    U = D.users.find((u) => u.email === U.email && u.active) || null;
    render();
    toast('Records restored.');
  } else if (a === 'cancelres') {
    S.res = null;
    render();
  } else if (a === 'dup') dup();
  else if (a === 'scan') scan();
  else if (a === 'mclose') closeModal();
  else if (a === 'mact') modalAct(t.dataset.x);
  else if (a === 'mopen') {
    closeModal();
    S.view = t.dataset.id;
    render();
  } else if (a === 'away') toggleAway();
  else if (a === 'reassign') reassign();
  else if (a === 'bell') {
    S.view = null;
    S.tab = { Approver: 'appr', Security: 'gate', Requester: 'mine', Admin: 'safe' }[U.role];
    render();
  } else if (a === 'fb') fbform();
  else if (a === 'fbsend') fbsend();
  else if (a === 'avatar') avatarMenu();
  else if (a === 'globe') globeMenu();
  else if (a === 'sbt') $('#side').classList.toggle('open');
  else if (a === 'gs') doSearch();
  else if (a === 'sl') {
    S.sl = +t.dataset.i;
    render();
  } else if (a === 'clrf') {
    S.st = '';
    render();
  } else if (a === 'pf') {
    const v = t.dataset.val;
    P[t.dataset.k] = v === 'true' ? true : v === 'false' ? false : v;
    savePf();
    applyPf();
    render();
  } else if (a === 'cfg') saveCfg();
  else if (a === 'cancel') cancelReq();
  else if (a === 'glcsv') glcsv();
  else if (a === 'sample') sample();
  else if (a === 'clearall') clearAll();
  else act(a);
});
document.addEventListener('input', (e) => {
  const i = e.target.id || '';
  if (i === 'q') {
    S.q = e.target.value;
    const c = e.target.selectionStart;
    render();
    const q = $('#q');
    q.focus();
    q.setSelectionRange(c, c);
  } else if (i.indexOf('rf_') === 0) fillRecs();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'rfile' && U && U.role === 'Admin') {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d.schema || !Array.isArray(d.passes) || !Array.isArray(d.users)) throw 0;
        S.res = d;
        render();
      } catch (x) {
        toast('That file is not a valid backup.');
      }
    };
    r.readAsText(f);
  } else if (e.target.id && e.target.id.indexOf('rf_') === 0) fillRecs();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'gs' && U) {
    doSearch();
  }
  if (e.key === 'Enter' && (e.target.id === 'em' || e.target.id === 'pw'))
    document.querySelector('[data-a="login"]').click();
});
const pend = () =>
  U.role === 'Approver'
    ? D.passes.filter(canApprove).length
    : U.role === 'Security'
      ? D.passes.filter((p) => p.status === 'Approved' || overdue(p)).length
      : U.role === 'Requester'
        ? D.passes.filter(
            (p) => p.byId === U.email && (p.status === 'Approved' || p.status === 'Rejected'),
          ).length
        : D.passes.filter((p) => !okSum(p)).length;

/* ===== home-menus ===== */
function dup() {
  const p = D.passes.find((x) => x.id === S.view);
  if (!p) return;
  S.tab = 'new';
  S.view = null;
  render();
  const f = (i, x) => {
    $('#f_' + i).value = x || '';
  };
  f('to', p.to);
  f('ap', p.ap);
  f('no', p.no);
  f('tr', p.tr);
  f('pl', p.pl);
  f('on', p.on);
  f('rm', p.rm);
  f('gr', p.gr);
  f('ta', p.ta);
  f('inv', p.refs['Supplier’s inv.']);
  f('way', p.refs['Waybill']);
  f('rr', p.refs['RR no.']);
  f('db', p.refs['Debit note #']);
  f('ch', p.refs['Cash/Check']);
  f('ot', p.refs['Others']);
  $('#items').innerHTML = '';
  p.items.forEach((i) => {
    addRow();
    const r = $('#items').lastChild;
    r.querySelector('.d').value = i.d;
    r.querySelector('.r').value = i.r;
    r.querySelector('.q').value = i.q;
    r.querySelector('.u').value = i.u;
    r.querySelector('.a').value = i.a;
  });
  toast('Copied. Review the details, then submit.');
}

const stf = (p) =>
  !S.st ||
  (S.st === 'Out'
    ? p.status === 'Released' && p.rt === 'For return'
    : S.st === 'Overdue'
      ? overdue(p)
      : p.status === S.st);
function banner(g, H, T) {
  const n = pend(),
    LT = { Requester: 'mine', Approver: 'all', Security: 'all', Admin: 'recs' }[U.role];
  const L = [
    [g + ', ' + U.name.split(' ')[0], H, ''],
    [
      n + (n == 1 ? ' item needs' : ' items need') + ' your attention',
      'Open the items waiting for you.',
      'bell',
    ],
    [
      'Out on loan: ' + T[2][1] + ' · Overdue: ' + T[3][1],
      'Follow up on items marked For return.',
      LT,
    ],
    ['Tip', 'Print a pass and scan its QR code at the gate to open it instantly.', ''],
  ];
  const i = (S.sl = ((S.sl || 0) + 4) % 4),
    x = L[i];
  return `<div class="ban"><h2>${esc(x[0])}</h2><p>${esc(x[1])}</p>${x[2] ? `<button class="btn s" ${x[2] === 'bell' ? 'data-a="bell"' : 'data-t="' + x[2] + '"'} style="margin-top:12px;align-self:flex-start;background:#fff;color:#0a6b3b;border-color:#fff">Open</button>` : ''}</div>
 <div class="dots"><button class="see" data-a="sl" data-i="${i - 1}" aria-label="Previous">‹</button>${L.map((_, k) => `<button class="dot ${k === i ? 'on' : ''}" data-a="sl" data-i="${k}" aria-label="Slide ${k + 1}"></button>`).join('')}<button class="see" data-a="sl" data-i="${i + 1}" aria-label="Next">›</button></div>`;
}

function setFs(z) {
  try {
    localStorage.setItem('egp_fs', z);
  } catch (e) {}
  document.body.style.fontSize = z + 'px';
  render();
}
try {
  const z = localStorage.getItem('egp_fs');
  if (z) document.body.style.fontSize = z + 'px';
} catch (e) {}
function sample() {
  if (U.role !== 'Admin') return;
  const u = (e) => D.users.find((x) => x.email === e),
    M = u('maria.santos@demo.local'),
    J = u('juan.delacruz@demo.local'),
    A = u('ana.reyes@demo.local'),
    R = u('ramon.torres@demo.local'),
    dd = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const I = [
    [{ d: 'Packaging film', r: '', q: '20', u: 'rolls', a: '15000' }],
    [{ d: 'Spare motor', r: 'SN-221', q: '1', u: 'pc', a: '42000' }],
  ];
  const mk = (by, to, it, st, rt, rd) => {
    const t = Date.now() - Math.random() * 4 * 864e5,
      p = {
        id: nextNo(),
        at: now(),
        day: today(),
        dept: by.dept,
        to,
        no: '',
        tr: 'Sample Trucking',
        pl: 'ABC 1234',
        on: '',
        od: '',
        refs: {
          'Supplier’s inv.': '',
          Waybill: '',
          'RR no.': '',
          'Debit note #': '',
          'Cash/Check': '',
          Others: '',
        },
        items: it,
        gr: '',
        ta: '',
        rt,
        rd,
        rm: 'Sample record',
        by: by.name,
        byId: by.email,
        status: 'Pending',
        log: [
          {
            t: now(),
            ts: t,
            w: by.name,
            a: 'Submitted',
            n: v('f_ap') ? 'Sent to ' + apName(v('f_ap')) : '',
          },
        ],
      },
      ap = by.dept === 'Production' ? A : u('liza.cruz@demo.local');
    if (st === 'Rejected') {
      p.status = st;
      p.log.push({ t: now(), ts: t + 36e5, w: ap.name, a: 'Rejected', n: 'Incomplete details' });
    } else if (st !== 'Pending') {
      p.status = 'Approved';
      p.approver = ap.name + ', ' + ap.title;
      p.log.push({ t: now(), ts: t + (1 + Math.random() * 5) * 36e5, w: ap.name, a: 'Approved' });
      if (st !== 'Approved') {
        p.status = 'Released';
        p.log.push({ t: now(), ts: t + 9e6, w: R.name, a: 'Released at gate' });
        if (st === 'Closed') {
          p.status = 'Closed';
          p.log.push({ t: now(), ts: t + 2e7, w: R.name, a: 'Marked returned' });
        }
      }
    }
    seal(p);
    D.passes.unshift(p);
  };
  mk(M, 'Distributor A', I[0], 'Pending', 'Not for return', '');
  mk(M, 'Supplier B', I[1], 'Approved', 'For return', dd(3));
  mk(M, 'Repair Shop C', I[1], 'Released', 'For return', dd(-1));
  mk(M, 'Customer D', I[0], 'Released', 'Not for return', '');
  mk(M, 'Vendor E', I[1], 'Closed', 'For return', dd(1));
  mk(J, 'Client F', I[0], 'Pending', 'Not for return', '');
  mk(M, 'Vendor G', I[0], 'Rejected', 'Not for return', '');
  adminLog('Added sample passes');
  commit();
  render();
  toast('Sample passes added.');
}
function clearAll() {
  if (U.role !== 'Admin') return;
  if (!S.cf) {
    S.cf = 1;
    setTimeout(() => (S.cf = 0), 4000);
    return toast('Click Delete all passes again to confirm.');
  }
  S.cf = 0;
  D.passes = [];
  adminLog('Deleted all passes');
  commit();
  render();
  toast('All passes deleted.');
}
function pop(h, top, right) {
  let e = $('#pop');
  if (!e) {
    e = document.createElement('div');
    e.id = 'pop';
    document.body.appendChild(e);
  }
  e.innerHTML = h;
  e.style.top = top + 'px';
  e.style.right = right + 'px';
  e.style.display = 'block';
}
function hidePop() {
  const e = $('#pop');
  if (e) e.style.display = 'none';
}
function avatarMenu() {
  pop(
    `<h3>${esc(U.name)}</h3><div class="note">${esc(U.email)}<br>${esc(U.role)} · ${esc(U.dept)}</div><div class="row"><button class="btn o s" data-t="set">Settings</button><button class="btn s" data-a="logout">Sign out</button></div>`,
    46,
    12,
  );
}
function globeMenu() {
  pop(
    `<h3>Switch demo account</h3>${D.users
      .filter((u) => u.active)
      .map(
        (u) =>
          `<button class="fav" data-sw="${esc(u.email)}">${esc(u.name)} <small>· ${esc(u.title)}</small></button>`,
      )
      .join('')}`,
    100,
    30,
  );
}
function fbform() {
  pop(
    '<h3>Share feedback</h3><textarea id="fbt" rows="4" placeholder="What can we improve?"></textarea><div class="row"><button class="btn s" data-a="fbsend">Send</button></div>',
    200,
    40,
  );
}
function fbsend() {
  const v = $('#fbt').value.trim();
  if (!v) return toast('Write your feedback first.');
  (D.fb = D.fb || []).push({ t: now(), w: U ? U.name : 'Not signed in', m: v });
  commit();
  hidePop();
  toast('Thank you for your feedback.');
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('#pop,[data-a="avatar"],[data-a="globe"],[data-a="fb"]')) hidePop();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hidePop();
    closeModal();
  }
  if (e.key === 'Enter' && e.target.id === 'gid') document.querySelector('[data-a="find"]').click();
});

const ls = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
};
const STORE_OK = (() => {
  try {
    localStorage.setItem('_t', '1');
    localStorage.removeItem('_t');
    return true;
  } catch (e) {
    return false;
  }
})();
const P = (() => {
  let p = {};
  try {
    p = JSON.parse(ls.get('egp_pf') || '{}');
  } catch (e) {}
  return Object.assign({ fs: '15', theme: 'light', start: 'home', alert: true }, p);
})();
const savePf = () => ls.set('egp_pf', JSON.stringify(P));

/* ===== settings-gatelog ===== */
function applyPf() {
  document.body.style.fontSize = P.fs + 'px';
  document.body.classList.toggle('dk', P.theme === 'dark');
}
function addDays(d, n) {
  const x = new Date(d + 'T00:00:00Z');
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
function startTab(d) {
  if (P.alert)
    setTimeout(() => {
      const n = pend();
      if (n) toast('You have ' + n + (n == 1 ? ' item' : ' items') + ' needing attention.');
    }, 500);
  return P.start === 'work' ? TABS[d.role][1][0] : 'home';
}
TABS.Security.push(['log', 'Gate log']);
TABS.Admin.splice(2, 0, ['log', 'Gate log']);
function tasks() {
  const v = vis(),
    a =
      U.role === 'Approver'
        ? v.filter(canApprove)
        : U.role === 'Security'
          ? v.filter((p) => p.status === 'Approved' || overdue(p))
          : U.role === 'Requester'
            ? v.filter(
                (p) =>
                  p.byId === U.email &&
                  (p.status === 'Approved' || p.status === 'Rejected' || overdue(p)),
              )
            : v.filter((p) => !okSum(p));
  return a.length
    ? tbl(a)
    : '<div class="empty">Nothing needs your action. You are all caught up.</div>';
}
function settings() {
  const pf = (k, v, l) =>
      `<button class="btn s ${String(P[k]) === String(v) ? '' : 'o'}" data-a="pf" data-k="${k}" data-val="${v}">${l}</button>`,
    c = D.cfg || {};
  return `<div class="card"><h2>Settings</h2><h3>Profile</h3><div class="kv"><div><b>Name</b>${esc(U.name)}</div><div><b>Email</b>${esc(U.email)}</div><div><b>Role</b>${U.role}</div><div><b>Department</b>${U.role === 'Requester' ? '<select id="s_dept" style="margin:2px 0">' + deptOpts(U.dept) + '</select> <button class="btn s" data-mydept="1">Save</button>' : esc(U.dept)}</div><div><b>Title</b>${esc(U.title)}</div></div>
 ${U.role === 'Admin' ? '<div class="row" style="margin-top:8px"><button class="btn o s" data-eu="' + D.users.indexOf(U) + '">Edit my details</button></div>' : ''}<h3>Password</h3><div class="g"><label>Current password<input id="cp0" type="password"></label><label>New password<input id="cp1" type="password"></label><label>Confirm new password<input id="cp2" type="password"></label></div><div class="row"><button class="btn s" data-pw="chg">Change password</button></div><h3>Display</h3><div class="row" style="margin-top:0">${pf('fs', '14', 'Small text')}${pf('fs', '15', 'Medium text')}${pf('fs', '17', 'Large text')}${pf('theme', 'light', 'Light')}${pf('theme', 'dark', 'Dark')}</div>
 <h3>When I sign in</h3><div class="row" style="margin-top:0">${pf('start', 'home', 'Open Home')}${pf('start', 'work', 'Open ' + TABS[U.role][1][1])}${pf('alert', true, 'Alert me')}${pf('alert', false, 'No alerts')}</div><p class="cfgn">These choices are saved on this browser.</p>
 ${
   U.role === 'Admin'
     ? `<h3>System rules</h3><div class="g"><label>Pass number prefix<input id="c_prefix" value="${esc(c.prefix || 'TNN')}" maxlength="6"></label><label>Company email domain<input id="c_dom" value="${esc(c.domain || 'demo.local')}" placeholder="e.g. nestle.com"></label><label>Web address of this system (for phone QR scans)<input id="c_url" value="${esc(c.url || '')}" placeholder="https://..."></label><label>Overdue grace period (days)<input id="c_grace" type="number" min="0" max="30" value="${c.grace || 0}"></label><label>High-value threshold (₱): needs an approval note<input id="c_hv" type="number" min="0" value="${c.hv ?? 50000}"></label></div><div class="row"><button class="btn s" data-a="cfg">Save rules</button></div>
 <h3>Demo data</h3><p class="note">Add sample passes to try the dashboard and reports, or remove every pass.</p><div class="row" style="margin-top:0"><button class="btn o s" data-a="sample">Add sample passes</button><button class="btn bad s" data-a="clearall">Delete all passes</button></div>
 `
     : ''
 }</div>`;
}
function saveCfg() {
  if (U.role !== 'Admin') return;
  const p = $('#c_prefix').value.trim().toUpperCase(),
    g = +$('#c_grace').value,
    h = +$('#c_hv').value;
  if (!/^[A-Z]{2,6}$/.test(p)) return toast('Prefix must be 2 to 6 letters.');
  if (!(g >= 0 && g <= 30)) return toast('Grace period must be 0 to 30 days.');
  if (!(h >= 0)) return toast('Enter a valid threshold.');
  const dm = ($('#c_dom').value || '').trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dm))
    return toast('Enter the company email domain, e.g. nestle.com');
  const ur = ($('#c_url').value || '').trim();
  if (ur && !/^https:\/\/[^\s]+$/.test(ur))
    return toast('The web address must start with https://');
  D.cfg = { prefix: p, grace: g, hv: h, domain: dm, url: ur };
  adminLog('Changed system rules');
  commit();
  render();
  const off = D.users.filter((u) => u.active && !okDomain(u.email)).length;
  toast(
    'Rules saved.' +
      (off ? ' ' + off + ' active user(s) use another email domain and cannot sign in.' : ''),
  );
}
function help() {
  const H = {
    Requester: [
      'Open New pass, choose the approver (unavailable ones are greyed out), then enter who the items go to and the item list.',
      'Press Submit for approval. Your department head or OIC reviews it. You can cancel it while it is still pending.',
      'Once approved, print the pass for the driver.',
      'For loaned items, make sure they come back by the expected date.',
    ],
    Approver: [
      'Open Approvals to see passes from your department.',
      'Open a pass, then Approve or Reject. A note is needed to reject, or to approve a high-value pass.',
      'You cannot approve your own pass. Use Mark me as away on Home when you are unavailable.',
    ],
    Security: [
      'Open Gate check and scan the QR code, or type the pass number. A pop-up shows the details and whether it is OK to release.',
      'Match the items and quantities on the truck, then Release at gate.',
      'When loaned items return, Mark as returned.',
      'Gate log lists every movement in and out.',
    ],
    Admin: [
      'Records & reports: filter, print or export CSV.',
      'Gate log: every movement in and out.',
      'Users: add people or disable access.',
      'Settings: pass prefix, overdue grace days and the high-value threshold.',
      'Backup & integrity: save a backup and check records.',
    ],
  }[U.role];
  return `<div class="card"><h2>How to use the E-Gate Pass</h2><ol>${H.map((x) => `<li>${x}</li>`).join('')}</ol><p class="note">The orange “to do” button at the top shows items waiting for you, and the search box opens any pass by number.</p></div>`;
}
function gatelog() {
  const E = [];
  D.passes.forEach((p) =>
    p.log.forEach((l) => {
      if (l.a === 'Released at gate' || l.a === 'Marked returned')
        E.push({
          ts: l.ts || 0,
          t: l.t,
          id: p.id,
          it: itx(p),
          to: p.to,
          tr: p.tr,
          pl: p.pl,
          ev: l.a === 'Released at gate' ? 'OUT' : 'IN',
          w: l.w,
          n: l.n || '',
        });
    }),
  );
  E.sort((a, b) => b.ts - a.ts);
  S.gl = E;
  return `<div class="card"><div class="top"><h2>Gate log</h2><button class="btn o s" data-a="glcsv">Export CSV</button></div>${E.length ? `<div class="sc"><table><thead><tr><th>Time</th><th>Movement</th><th>E-Pass No.</th><th>Destination</th><th>Items</th><th>Trucker / plate</th><th>Guard</th><th>Note</th></tr></thead><tbody>${E.map((e) => `<tr><td>${esc(e.t)}</td><td><span class="chip ${e.ev === 'OUT' ? 'Released' : 'Closed'}">${e.ev === 'OUT' ? '↑ OUT' : '↓ IN'}</span></td><td><button class="see" data-v="${e.id}">${e.id}</button></td><td>${esc(e.to)}</td><td>${esc(e.it)}</td><td>${esc(e.tr)} ${esc(e.pl)}</td><td>${esc(e.w)}</td><td>${esc(e.n)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No gate movements yet.</div>'}</div>`;
}
async function glcsv() {
  const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"',
    r =
      '\ufeff' +
      [
        [
          'Time',
          'Movement',
          'E-Pass No.',
          'Destination',
          'Items',
          'Trucker',
          'Plate',
          'Guard',
          'Note',
        ],
        ...S.gl.map((e) => [e.t, e.ev, e.id, e.to, e.it, e.tr, e.pl, e.w, e.n]),
      ]
        .map((x) => x.map(q).join(','))
        .join('\r\n');
  if (await dl('EGP-gate-log-' + today() + '.csv', r, 'text/csv')) toast('Gate log exported.');
}
function cancelReq() {
  const p = D.passes.find((x) => x.id === S.view);
  if (!p || p.byId !== U.email || p.status !== 'Pending')
    return toast('Only your own pending passes can be cancelled.');
  p.status = 'Voided';
  p.log.push({ t: now(), ts: Date.now(), w: U.name, a: 'Cancelled by requester' });
  seal(p);
  commit();
  render();
  toast('Request cancelled.');
}
applyPf();

function render() {
  if (window._cam) {
    window._cam.getTracks().forEach((x) => x.stop());
    window._cam = null;
  }
  if (!U) {
    loginView();
    return;
  }
  const n = pend(),
    ts = TABS[U.role].concat([
      ['set', 'Settings'],
      ['help', 'Help'],
    ]);
  if (!ts.some((t) => t[0] === S.tab)) S.tab = 'home';
  const wt = { Approver: 'appr', Security: 'gate', Requester: 'mine', Admin: 'safe' }[U.role];
  $('#who').innerHTML =
    `${U.role === 'Security' ? '' : '<button class="btn o s" data-vfy="1">Verify pass</button>'}${n ? `<button class="pill" data-t="${wt}">${n} to do</button>` : ''}<span class="me"><b>${esc(U.name)}</b><br><small>${esc(U.title)}, ${esc(U.dept)}</small></span><button class="btn o s" data-a="logout">Sign out</button>`;
  $('#tabs').innerHTML = ts
    .map(
      (t) =>
        `<button class="tab ${S.tab === t[0] && !S.view ? 'on' : ''}" data-t="${t[0]}">${t[1]}</button>`,
    )
    .join('');
  const m = $('#main');
  if (S.view) {
    const p = D.passes.find((x) => x.id === S.view);
    m.innerHTML = detail(p);
    const q = $('#qr');
    if (q && p && window.QRCode)
      new QRCode(q, {
        text: qrText(p),
        width: 240,
        height: 240,
        correctLevel: QRCode.CorrectLevel.L,
      });
    return;
  }
  m.innerHTML = {
    home,
    new: form,
    mine: () => list('mine'),
    hist: () => list('hist'),
    appr: () => list('appr'),
    all: () => list('all'),
    gate,
    recs,
    users,
    safe,
    set: settings,
    help,
    log: gatelog,
  }[S.tab]();
  if (S.tab === 'new') {
    addRow();
    addRow();
  }
  if (S.tab === 'recs') {
    if (S.st && $('#rf_st')) {
      $('#rf_st').value = { Out: 'Released', Overdue: 'Released' }[S.st] || S.st;
      if (S.st === 'Out' || S.st === 'Overdue') $('#rf_rt').value = 'For return';
    }
    fillRecs();
  }
  window.scrollTo(0, 0);
}
function doSearch() {
  if (!U) return;
  S.q = $('#gs').value.trim();
  S.st = '';
  const p = D.passes.find((x) => x.id === S.q.toUpperCase() && canView(x));
  S.view = p ? p.id : null;
  const T = TABS[U.role].map((t) => t[0]);
  S.tab = T.includes('all') ? 'all' : T.includes('mine') ? 'mine' : 'recs';
  render();
  if (S.tab === 'recs' && !S.view) {
    $('#rf_q').value = S.q;
    fillRecs();
  }
}
function home() {
  const v = vis(),
    c = (f) => v.filter(f).length,
    hr = new Date().getHours(),
    g = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const H = {
    Requester: 'File a pass for items leaving the factory and follow its approval.',
    Approver: 'Review passes from your department before items go out.',
    Security: 'Check each approved pass against the truck before release.',
    Admin: 'Keep the records complete, export reports and back up regularly.',
  }[U.role];
  const T = [
    ['Waiting for approval', c((p) => p.status === 'Pending')],
    ['Approved, ready for gate', c((p) => p.status === 'Approved')],
    ['Out on loan', c((p) => p.status === 'Released' && p.rt === 'For return')],
    ['Overdue returns', c(overdue)],
  ];
  const ap = v
    .map((p) => {
      const a = p.log.find((l) => l.a === 'Approved');
      return a && a.ts && p.log[0].ts ? a.ts - p.log[0].ts : null;
    })
    .filter((x) => x != null);
  const avg = ap.length
      ? (ap.reduce((a, b) => a + b, 0) / ap.length / 36e5).toFixed(1) + ' h'
      : '–',
    ret = c((p) => p.rt === 'For return' && p.status === 'Closed'),
    late = c(overdue),
    ot = ret + late ? Math.round((ret / (ret + late)) * 100) + '%' : '–';
  return `${STORE_OK ? '' : '<div class="card warnb">Browser storage is blocked here, so records are lost when this page closes. Open the file in Chrome or Edge, or host it online, to keep them. You can also save a backup file.</div>'}${U.role === 'Admin' && backupDue() ? '<div class="card warnb">Backup due: records changed since the last backup. Open Backup &amp; integrity.</div>' : ''}
 <h2 style="margin:0 0 4px">${g}, ${esc(U.name.split(' ')[0])}</h2><p class="note" style="margin:0 0 14px">${H}</p>
 <div class="row" style="margin:0 0 18px">${TABS[U.role]
   .slice(1)
   .map((t) => `<button class="btn o s" data-t="${t[0]}">${t[1]}</button>`)
   .join(
     '',
   )}${U.role === 'Approver' ? `<button class="btn s ${U.away ? '' : 'o'}" data-a="away">${U.away ? 'You are away. Mark me available' : 'Mark me as away'}</button>` : ''}</div>
 <div class="tiles">${T.map((t, i) => `<div class="tile ${i == 3 ? 'hot' : ''}" data-f="${['Pending', 'Approved', 'Out', 'Overdue'][i]}"><b>${t[1]}</b>${t[0]}</div>`).join('')}</div>
 <div class="hm2"><div class="card"><h2>Needs your action</h2>${tasks()}</div><div class="card"><h2>Overview</h2><p class="note">Avg. approval time: <b>${avg}</b><br>On-time returns: <b>${ot}</b></p>${[
   'Pending',
   'Approved',
   'Released',
   'Closed',
   'Rejected',
   'Voided',
 ]
   .map((x) => {
     const k = c((p) => p.status === x);
     return `<div class="bar" data-f="${x}"><span>${x}</span><i style="width:${v.length ? (k / v.length) * 100 : 0}%"></i><b>${k}</b></div>`;
   })
   .join('')}</div></div>
 <div class="card"><div class="hd"><h2>Latest passes</h2><button class="see" data-t="${{ Requester: 'mine', Approver: 'all', Security: 'all', Admin: 'recs' }[U.role]}">View all</button></div>${tbl(v.slice(0, 5))}</div>`;
}

const ascii = (t) =>
  String(t == null ? '' : t)
    .replace(/[^\x20-\x7E]/g, '')
    .trim();
const core = (p) =>
  h53([p.id, p.to, JSON.stringify(p.items), p.tr, p.pl, p.rt, p.rd].join('|')).slice(0, 8);

/* ===== qr-scan ===== */
function qrText(p) {
  const it = p.items
    .map((i) => (i.q + ' ' + ascii(i.u) + ' ' + ascii(i.d)).trim())
    .join('; ')
    .slice(0, 240);
  return [
    'EGP|' + p.id,
    'To: ' + ascii(p.to).slice(0, 60),
    'From: ' + ascii(p.dept) + ' / ' + ascii(p.by),
    'Items: ' + it,
    'Truck: ' + ascii(p.tr + ' ' + p.pl),
    'Approver: ' + ascii(p.approver || p.apn || 'pending'),
    'Appr-at: ' +
      ascii(
        (
          p.log
            .slice()
            .reverse()
            .find((l) => l.a === 'Approved') || {}
        ).t || '',
      ),
    'Return: ' + (p.rt === 'For return' ? 'by ' + p.rd : 'Not for return'),
    'Filed: ' + p.day,
    'Chk: ' + core(p),
  ].join('\n');
}
function parseQr(t) {
  t = String(t);
  const m = t.match(/EGP\|([A-Z]{2,6}-\d{4}-\d{5})/i);
  if (!m) return null;
  const g = (k) => {
    const r = t.match(new RegExp('^' + k + ': (.*)$', 'm'));
    return r ? r[1].trim() : '';
  };
  return {
    id: m[1].toUpperCase(),
    to: g('To'),
    from: g('From'),
    items: g('Items'),
    truck: g('Truck'),
    approver: g('Approver'),
    aat: g('Appr-at'),
    ret: g('Return'),
    filed: g('Filed'),
    chk: g('Chk'),
  };
}
function handleScan(raw) {
  raw = String(raw || '').trim();
  if (!raw) return toast('Scan the QR code or enter the pass number.');
  const q = parseQr(raw),
    id = q ? q.id : raw.toUpperCase(),
    p = D.passes.find((x) => x.id === id);
  if (!p && !q) return toast('No pass with that number.');
  scanModal(p, q);
}
function scanModal(p, q) {
  const d = p
    ? {
        id: p.id,
        to: p.to,
        from: p.dept + ' / ' + p.by,
        items: p.items.map((i) => (i.q + ' ' + i.u + ' ' + i.d).trim()).join('; '),
        truck: (p.tr + ' ' + p.pl).trim(),
        approver: p.approver || p.apn || 'Not yet approved',
        ret: p.rt === 'For return' ? 'Return by ' + p.rd : 'Not for return',
        filed: p.day,
      }
    : q;
  const bad = !!(p && q && q.chk && q.chk !== core(p));
  const AL =
    p &&
    p.log
      .slice()
      .reverse()
      .find((l) => l.a === 'Approved');
  let cls, vd;
  if (!p) {
    cls = 'wa';
    vd =
      'Not found in this system. The QR code says: ' +
      (q && q.approver && q.approver !== 'pending'
        ? 'approved by ' + esc(q.approver) + (q.aat ? ' on ' + esc(q.aat) : '')
        : 'not approved') +
      '. Confirm with the approver before releasing.';
  } else if (p.status === 'Approved') {
    cls = 'ok';
    vd =
      '✓ VERIFIED: This gate pass was APPROVED by ' +
      esc(p.approver || 'the approver') +
      (AL ? ' on ' + esc(AL.t) : '') +
      '.' +
      (U.role === 'Security' ? ' OK to release after you check the truck.' : '');
  } else if (p.status === 'Pending') {
    cls = 'no';
    vd = 'NOT APPROVED YET. Do not release.';
  } else if (p.status === 'Released' && p.rt === 'For return') {
    cls = 'wa';
    vd = 'ALREADY OUT ON LOAN. Use this scan to receive the return.';
  } else if (p.status === 'Released' || p.status === 'Closed') {
    cls = 'wa';
    vd = 'Already completed (' + p.status + ').';
  } else {
    cls = 'no';
    vd = p.status.toUpperCase() + '. Do not release.';
  }
  const rel = p && !bad && allowed('release', p),
    ret = p && !bad && allowed('return', p);
  let m = $('#modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'modal';
    document.body.appendChild(m);
  }
  m.className = 'ov';
  m.dataset.id = d.id;
  m.innerHTML = `<div class="mb"><div class="note">Gate pass verification</div><div class="no">${esc(d.id)}</div>${p ? `<div style="margin-top:6px">${chip(p)}</div>` : ''}
 ${bad ? '<div class="vd no">The details on this QR code do not match the system record. Do not release. Check with the approver.</div>' : `<div class="vd ${cls}">${vd}</div>`}
 <div class="kv"><div><b>Despatched to</b>${esc(d.to) || '–'}</div><div><b>Truck / plate</b>${esc(d.truck) || '–'}</div><div><b>Item status</b>${esc(d.ret) || '–'}</div></div><h3>Check these items on the truck</h3><ul class="il">${
   (d.items || '')
     .split('; ')
     .filter(Boolean)
     .map((x) => `<li>${esc(x)}</li>`)
     .join('') || '<li>–</li>'
 }</ul><details class="md"><summary>More details</summary><div class="kv"><div><b>From</b>${esc(d.from) || '–'}</div><div><b>Approved by</b>${esc(d.approver) || '–'}</div><div><b>Filed</b>${esc(d.filed) || '–'}</div></div></details>
 ${rel || ret ? `<label style="margin-top:12px">Gate note (optional)<textarea id="note" rows="2"></textarea></label>` : ''}
 <div class="row">${rel ? '<button class="btn ok" data-a="mact" data-x="release">Release at gate</button>' : ''}${ret ? '<button class="btn ok" data-a="mact" data-x="return">Mark as returned</button>' : ''}${p && canView(p) ? `<button class="btn o" data-a="mopen" data-id="${p.id}">Open full pass</button>` : ''}<button class="btn o" data-a="mclose">Close</button></div></div>`;
}
function closeModal() {
  const m = $('#modal');
  if (m) m.remove();
}
function modalAct(a) {
  const m = $('#modal');
  if (!m) return;
  S.view = m.dataset.id;
  act(a);
  closeModal();
}
async function scan() {
  const bd = window.BarcodeDetector ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
  if (!bd && !window.jsQR)
    return toast('This browser cannot scan QR codes. Use Chrome or Edge, or type the pass number.');
  try {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }),
      v = $('#cam'),
      cv = document.createElement('canvas');
    window._cam = st;
    v.style.display = 'block';
    v.srcObject = st;
    await v.play();
    const t = setInterval(async () => {
      try {
        let raw = '';
        if (bd) {
          const r = await bd.detect(v);
          raw = r[0] ? r[0].rawValue : '';
        } else if (v.videoWidth) {
          cv.width = v.videoWidth;
          cv.height = v.videoHeight;
          const x = cv.getContext('2d');
          x.drawImage(v, 0, 0);
          const im = x.getImageData(0, 0, cv.width, cv.height),
            r = jsQR(im.data, im.width, im.height);
          raw = r ? r.data : '';
        }
        if (raw) {
          clearInterval(t);
          st.getTracks().forEach((x) => x.stop());
          window._cam = null;
          v.style.display = 'none';
          handleScan(raw);
        }
      } catch (e) {}
    }, 400);
  } catch (e) {
    toast('Camera not available.');
  }
}
const aprs = (dept) =>
  D.users.filter(
    (u) => u.role === 'Approver' && u.active && u.dept === dept && (!U || u.email !== U.email),
  );
const apName = (e) => {
  const u = D.users.find((x) => x.email === e);
  return u ? u.name + ', ' + u.title : '';
};
function apOpts(dept, cur) {
  return (
    '<option value="">Any available approver in ' +
    esc(dept) +
    '</option>' +
    aprs(dept)
      .map(
        (u) =>
          `<option value="${esc(u.email)}" ${u.away ? 'disabled' : ''} ${u.email === cur ? 'selected' : ''}>${esc(u.name)} (${esc(u.title)})${u.away ? ' · unavailable' : ''}</option>`,
      )
      .join('')
  );
}
function reassignCard(p) {
  if (
    p.status !== 'Pending' ||
    !(p.byId === U.email || U.role === 'Admin' || (U.role === 'Approver' && p.ap === U.email))
  )
    return '';
  return `<div class="card np"><h3 style="margin-top:0">Change approver</h3><p class="note">Now: ${esc(p.apn || 'Any available approver')}. Use this if the selected approver is not available.</p><div class="row" style="margin-top:0"><select id="ra" style="max-width:340px">${apOpts(p.dept, p.ap)}</select><button class="btn s" data-a="reassign">Save</button></div></div>`;
}
function reassign() {
  const p = D.passes.find((x) => x.id === S.view),
    v = $('#ra').value;
  if (
    !p ||
    p.status !== 'Pending' ||
    !(p.byId === U.email || U.role === 'Admin' || (U.role === 'Approver' && p.ap === U.email))
  )
    return toast('You cannot change this approver.');
  const u = D.users.find((x) => x.email === v);
  if (u && u.away) return toast('That approver is unavailable.');
  p.ap = v;
  p.apn = v ? apName(v) : '';
  p.log.push({
    t: now(),
    ts: Date.now(),
    w: U.name + ' (' + U.title + ')',
    a: 'Approver changed',
    n: 'Now: ' + (p.apn || 'any available approver'),
  });
  seal(p);
  commit();
  render();
  toast('Approver updated.');
}
function toggleAway() {
  if (U.role !== 'Approver') return;
  U.away = !U.away;
  commit();
  render();
  toast(
    U.away
      ? 'You are marked unavailable. Requesters cannot select you.'
      : 'You are marked available.',
  );
}

render();

/* ===== roles-and-lists ===== */
/* v7 additions: role-based views and organised lists */
const tblFull = window.tbl,
  origDetail = window.detail;
const nxt = (p) => {
  const R = U.role,
    L = p.log[p.log.length - 1] || {};
  if (p.status === 'Pending')
    return R === 'Approver' ? 'Waiting for your review' : 'Waiting for ' + (p.apn || 'an approver');
  if (p.status === 'Approved')
    return R === 'Security'
      ? 'Check the truck, then release'
      : R === 'Requester'
        ? 'Approved: print for the driver'
        : 'Approved, waiting at the gate';
  if (p.status === 'Released')
    return p.rt === 'For return'
      ? overdue(p)
        ? 'Overdue: was due ' + p.rd
        : 'Out on loan, back by ' + p.rd
      : 'Left the factory';
  if (p.status === 'Rejected') return 'Rejected' + (L.n ? ': ' + L.n : '');
  return p.status === 'Closed' ? 'Completed' : 'Cancelled';
};
const ago = (p) => {
  const h = Math.max(0, Math.round((Date.now() - (p.ts || Date.now())) / 36e5));
  return h < 1 ? 'just now' : h < 48 ? h + ' h ago' : Math.round(h / 24) + ' days ago';
};
const isDone = (p) => p.status === 'Closed' || p.status === 'Rejected' || p.status === 'Voided';
const needs = (p) => {
  const R = U.role;
  return R === 'Approver'
    ? canApprove(p)
    : R === 'Security'
      ? p.status === 'Approved' || overdue(p)
      : R === 'Requester'
        ? p.byId === U.email && (p.status === 'Approved' || p.status === 'Rejected' || overdue(p))
        : overdue(p) || !okSum(p);
};
const CF = [
  ['All', () => 1],
  ['Pending', (p) => p.status === 'Pending'],
  ['Approved', (p) => p.status === 'Approved'],
  ['Out on loan', (p) => p.status === 'Released' && p.rt === 'For return'],
  ['Overdue', overdue],
  ['Done', isDone],
];
const mid = (p) => {
  const R = U.role,
    t = amt(p);
  if (R === 'Approver')
    return (
      esc(p.by) +
      ' · ' +
      p.items.length +
      ' item(s)' +
      (t ? ' · ₱' + t.toLocaleString() : '') +
      ' · ' +
      ago(p)
    );
  if (R === 'Security')
    return esc((p.tr + ' ' + p.pl).trim() || 'No truck info') + ' · ' + p.items.length + ' item(s)';
  if (R === 'Requester') return esc(nxt(p));
  return esc(p.by) + ' · ' + esc(p.dept);
};
const pchips = (p) =>
  '<span class="chip ' +
  p.status +
  '">' +
  G[p.status] +
  ' ' +
  p.status +
  '</span>' +
  (overdue(p) ? ' <span class="chip Overdue">! Overdue</span>' : '') +
  (p.hv ? ' <span class="chip">₱ High value</span>' : '') +
  (p.rt === 'For return' && p.status !== 'Released'
    ? ' <span class="chip FR">↺ For return</span>'
    : '');
const lbl = (p) =>
  canApprove(p)
    ? 'Review'
    : U.role === 'Security' && p.status === 'Approved'
      ? 'Release'
      : U.role === 'Security' && p.status === 'Released' && p.rt === 'For return'
        ? 'Receive return'
        : 'Open';
const prow = (p, g) =>
  '<div class="pr ' +
  g +
  '"><div><b>' +
  esc(p.to) +
  '</b><small>' +
  p.id +
  ' · ' +
  esc(p.day) +
  '</small></div><div class="n2">' +
  mid(p) +
  '</div><div>' +
  pchips(p) +
  '</div><button class="btn s ' +
  (g === 'g1' ? '' : 'o') +
  '" data-v="' +
  p.id +
  '">' +
  lbl(p) +
  '</button><div class="itm"><b>Items:</b> ' +
  (esc(itx(p, 5)) || '–') +
  '</div><div class="itm"><b>Prepared by:</b> ' +
  esc(p.by) +
  ' · <b>Approved by:</b> ' +
  (esc(p.approver || lgw(p, /approv/i)) || '–') +
  ' · <b>To:</b> ' +
  esc(p.to) +
  '</div></div>';
window.tbl = function (a) {
  if (S.tab === 'recs' || S.view) return tblFull(a);
  if (!a.length) return '<div class="empty">No passes to show.</div>';
  if (!['mine', 'appr', 'all', 'hist'].includes(S.tab))
    return (
      '<div class="pl">' +
      a.map((p) => prow(p, needs(p) ? 'g1' : isDone(p) ? 'g3' : 'g2')).join('') +
      '</div>'
    );
  const cf = S.cf || 'All',
    sort = S.so || 'new',
    pred = (CF.find((c) => c[0] === cf) || CF[0])[1];
  const chips =
    '<div class="fcs">' +
    CF.map(
      (c) =>
        '<button class="fc ' +
        (c[0] === cf ? 'on' : '') +
        '" data-cf="' +
        c[0] +
        '">' +
        c[0] +
        ' <i>' +
        a.filter(c[1]).length +
        '</i></button>',
    ).join('') +
    '<select id="cs" aria-label="Sort"><option value="new"' +
    (sort === 'new' ? ' selected' : '') +
    '>Newest first</option><option value="old"' +
    (sort === 'old' ? ' selected' : '') +
    '>Oldest first</option><option value="od"' +
    (sort === 'od' ? ' selected' : '') +
    '>Overdue first</option></select></div>';
  let b = a.filter(pred).slice();
  b.sort((x, y) =>
    sort === 'old'
      ? x.ts - y.ts
      : sort === 'od'
        ? overdue(y) - overdue(x) || y.ts - x.ts
        : y.ts - x.ts,
  );
  if (U.role === 'Approver')
    b.sort((x, y) => (needs(y) && y.hv ? 1 : 0) - (needs(x) && x.hv ? 1 : 0));
  const lim = S.sh || 10,
    G3 = [
      ['Needs your action', 'g1', b.filter(needs)],
      ['In progress', 'g2', b.filter((p) => !needs(p) && !isDone(p))],
      ['Completed, rejected or cancelled', 'g3', b.filter((p) => !needs(p) && isDone(p))],
    ];
  let shown = 0;
  const out = G3.filter((g) => g[2].length)
    .map((g) => {
      const rows = g[2].filter(() => shown++ < lim * 3).slice(0, lim);
      const more =
        g[2].length > rows.length
          ? '<button class="btn o s" data-cf-more="1">Show more (' +
            (g[2].length - rows.length) +
            ')</button>'
          : '';
      const body = '<div class="pl">' + rows.map((p) => prow(p, g[1])).join('') + '</div>' + more;
      return g[1] === 'g3'
        ? '<details class="gp g3"' +
            (cf === 'Done' ? ' open' : '') +
            '><summary class="gh">' +
            g[0] +
            ' <i>' +
            g[2].length +
            '</i></summary>' +
            body +
            '</details>'
        : '<div class="gp ' +
            g[1] +
            '"><div class="gh">' +
            g[0] +
            ' <i>' +
            g[2].length +
            '</i></div>' +
            body +
            '</div>';
    })
    .join('');
  return chips + (out || '<div class="empty">Nothing under “' + cf + '”.</div>');
};
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-cf],[data-cf-more],[data-t]');
  if (!c) return;
  if (c.dataset.t) {
    S.cf = 'All';
    S.sh = 10;
    S.so = 'new';
    return;
  }
  if (c.dataset.cf) {
    S.cf = c.dataset.cf;
    S.sh = 10;
  } else S.sh = (S.sh || 10) + 10;
  render();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'cs') {
    S.so = e.target.value;
    render();
  }
});
window.addEventListener('beforeprint', () =>
  document.querySelectorAll('details.md').forEach((d) => (d.open = true)),
);
window.detail = function (p) {
  if (!p || !canView(p))
    return '<div class="empty">Pass not found, or you don’t have access to it.</div>';
  if (U.role === 'Admin') return origDetail(p);
  const R = U.role,
    tot = amt(p),
    ret = p.rt === 'For return' ? 'For return, back by ' + esc(p.rd) : 'Not for return';
  let act = '';
  if (canApprove(p))
    act =
      '<label>Note (required to reject, or to approve a high-value pass)<textarea id="note" rows="2"></textarea></label><div class="row"><button class="btn ok" data-a="approve">Approve</button><button class="btn bad" data-a="reject">Reject</button></div>';
  else if (allowed('release', p))
    act =
      '<p class="note">Match the items and quantities on the truck, then release.</p><label>Gate note (optional)<textarea id="note" rows="2"></textarea></label><div class="row"><button class="btn ok" data-a="release">Release at gate</button></div>';
  else if (allowed('return', p))
    act =
      '<label>Return note, e.g. partial or damaged (optional)<textarea id="note" rows="2"></textarea></label><div class="row"><button class="btn ok" data-a="return">Mark as returned</button></div>';
  const kv = (a) =>
    '<div class="kv" style="margin-top:12px">' +
    a
      .map(
        (x) => '<div><b>' + x[0] + '</b>' + (x[1] === '' || x[1] == null ? '–' : x[1]) + '</div>',
      )
      .join('') +
    '</div>';
  const gl = {
    Requester: [
      ['Despatched to', esc(p.to)],
      ['Item status', ret],
      ['Approver', esc(p.apn || 'Any available approver')],
      ['Filed', esc(p.day)],
    ],
    Approver: [
      ['Prepared by', esc(p.by) + ' · ' + esc(p.dept)],
      ['Despatched to', esc(p.to)],
      ['Total value', tot ? '₱' + tot.toLocaleString() + (p.hv ? ' · High value' : '') : '–'],
      ['Item status', ret],
      ['Remarks', esc(p.rm)],
    ],
    Security: [
      ['Despatched to', esc(p.to)],
      ['Truck / plate', esc((p.tr + ' ' + p.pl).trim())],
      ['Item status', ret],
      ['Approved by', esc(p.approver || 'Not yet approved')],
    ],
  }[R];
  const A = R === 'Approver';
  return (
    '<div class="np row" style="margin:0 0 12px"><button class="btn o" data-a="back">← Back</button><button class="btn" data-a="pdf">Download PDF</button><button class="btn o" data-a="print">Print</button>' +
    (p.byId === U.email ? '<button class="btn o" data-a="dup">Copy to new pass</button>' : '') +
    (p.byId === U.email && p.status === 'Pending'
      ? '<button class="btn bad" data-a="cancel">Cancel request</button>'
      : '') +
    '</div>' +
    '<div class="card pa"><div class="top"><div><div class="note">Electronic Gate Pass · Despatched at Tanauan Factory</div><div class="note" style="margin-top:6px">E-Pass No.</div><div class="no">' +
    p.id +
    '</div><div style="margin-top:6px">' +
    pchips(p) +
    '</div></div><div><div id="qr"></div><div class="note" style="text-align:center;font-size:11px;margin-top:4px">Scan at the gate</div></div></div>' +
    steps(p) +
    '<div class="na">' +
    esc(nxt(p)) +
    '</div>' +
    kv(gl) +
    '<h3>Items</h3><div class="sc"><table><thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Unit</th>' +
    (A ? '<th>Amount (₱)</th>' : '') +
    '</tr></thead><tbody>' +
    p.items
      .map(
        (i, n) =>
          '<tr><td>' +
          (n + 1) +
          '</td><td>' +
          esc(i.d) +
          '</td><td>' +
          esc(i.q) +
          '</td><td>' +
          esc(i.u) +
          '</td>' +
          (A ? '<td>' + (i.a ? Number(i.a).toLocaleString() : '') + '</td>' : '') +
          '</tr>',
      )
      .join('') +
    '</tbody></table></div>' +
    '<details class="md"><summary>More details</summary>' +
    kv(
      [
        ['Date filed', esc(p.at)],
        ['Prepared by', esc(p.by)],
        ['Department', esc(p.dept)],
        ['Destination no.', esc(p.no)],
        ['Trucker / plate', esc((p.tr + ' ' + p.pl).trim())],
        ['Order ref.', esc((p.on + ' ' + p.od).trim())],
        [
          'Gross / Tare / Net (kg)',
          esc(p.gr || '–') + ' / ' + esc(p.ta || '–') + ' / ' + esc(net(p) || '–'),
        ],
      ].concat(Object.entries(p.refs).map(([k, v]) => [k, esc(v)])),
    ) +
    (A ? '' : '<h3>Remarks</h3><div>' + (esc(p.rm) || '–') + '</div>') +
    '<h3>Approval trail</h3><ul class="log">' +
    p.log
      .map(
        (l) =>
          '<li>' +
          esc(l.t) +
          ' · ' +
          esc(l.w) +
          ' · ' +
          esc(l.a) +
          (l.n ? ' – ' + esc(l.n) : '') +
          '</li>',
      )
      .join('') +
    '</ul><div class="sig"><div><b class="sn">' +
    sigApprover(p) +
    '</b><span class="sl">Approved by (Head / OIC)</span>' +
    sigDate(p, 'a') +
    '</div><div><b class="sn">' +
    sigReceiver(p) +
    '</b><span class="sl">Received above articles in good order and condition – Name, signature, date</span>' +
    sigDate(p, 'r') +
    '</div></div></details></div>' +
    (act ? '<div class="card np">' + act + '</div>' : '') +
    reassignCard(p)
  );
};

/* ===== departments-approvers ===== */
/* v8: company email only, department, approver search */
function apList() {
  const box = $('#apr'),
    inp = $('#f_aps');
  if (!box || !inp) return;
  const dd = ($('#f_dept') || {}).value || U.dept,
    q = inp.value.trim().toLowerCase();
  const m = D.users.filter(
    (u) =>
      u.role === 'Approver' &&
      u.active &&
      u.dept === dd &&
      u.email !== U.email &&
      (!q || (u.name + ' ' + u.email + ' ' + u.title).toLowerCase().includes(q)),
  );
  box.innerHTML = m.length
    ? m
        .map(
          (u) =>
            '<button type="button" class="apo" data-ap="' +
            esc(u.email) +
            '"' +
            (u.away ? ' disabled' : '') +
            '><b>' +
            esc(u.name) +
            '</b> <span>' +
            esc(u.title) +
            ' · ' +
            esc(u.email) +
            (u.away ? ' · unavailable' : '') +
            '</span></button>',
        )
        .join('')
    : '<div class="note" style="padding:8px">No approver in ' +
      esc(dd) +
      ' matches “' +
      esc(inp.value) +
      '”.</div>';
  box.style.display = 'block';
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'f_aps') {
    $('#f_ap').value = '';
    apList();
  }
});
document.addEventListener('focusin', (e) => {
  if (e.target.id === 'f_aps') apList();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'f_dept' && $('#f_aps')) {
    $('#f_aps').value = '';
    $('#f_ap').value = '';
    apList();
    $('#apr').style.display = 'none';
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ap],[data-mydept]');
  if (b && b.dataset.ap) {
    const u = D.users.find((x) => x.email === b.dataset.ap);
    if (u) {
      $('#f_ap').value = u.email;
      $('#f_aps').value = u.name + ' (' + u.title + ') · ' + u.email;
      $('#apr').style.display = 'none';
    }
    return;
  }
  if (b && b.dataset.mydept) {
    const v = ($('#s_dept') || {}).value;
    if (v && U.role === 'Requester') {
      U.dept = v;
      commit();
      render();
      toast('Department updated.');
    }
    return;
  }
  if (!e.target.closest('.apw')) {
    const x = $('#apr');
    if (x) x.style.display = 'none';
  }
});

/* ===== passwords ===== */
/* v9: personal passwords */
const _en = new TextEncoder(),
  newSalt = () =>
    [...crypto.getRandomValues(new Uint8Array(12))]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('');
async function hashPw(pw, salt) {
  try {
    const k = await crypto.subtle.importKey('raw', _en.encode(pw), 'PBKDF2', false, ['deriveBits']),
      b = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: _en.encode(salt), iterations: 100000 },
        k,
        256,
      );
    return 'p:' + [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return 'w:' + h53(salt + pw) + h53(pw + salt);
  }
}
const pwOk = (p) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
const pwMsg = 'Password needs at least 8 characters, with letters and numbers.';
function finish(d) {
  d.fl = 0;
  d.lu = 0;
  U = d;
  S.tab = startTab(d);
  S.view = null;
  try {
    sessionStorage.setItem('egp_u', d.email);
  } catch (x) {}
  commit();
  render();
}
function pwModal(d, title, note) {
  let m = $('#modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'modal';
    document.body.appendChild(m);
  }
  m.className = 'ov';
  m.innerHTML =
    '<div class="mb"><h2>' +
    title +
    '</h2><p class="note">' +
    note +
    '</p><label>New password<input id="np1" type="password" autocomplete="new-password"></label><label style="margin-top:8px">Confirm new password<input id="np2" type="password" autocomplete="new-password"></label><div class="row"><button class="btn" data-pw="save" data-e2="' +
    esc(d.email) +
    '">Save and sign in</button><button class="btn o" data-a="mclose">Cancel</button></div></div>';
  setTimeout(() => {
    const x = $('#np1');
    if (x) x.focus();
  }, 50);
}
async function doLogin() {
  const em = $('#em').value.trim().toLowerCase(),
    pw = ($('#pw') || {}).value || '';
  if (!okDomain(em)) return toast('Sign in with your company email (@' + domOf() + ').');
  if (!pw) return toast('Enter your password.');
  const d = D.users.find((x) => x.email === em);
  if (!d || !d.active) return toast('Incorrect email or password.');
  if (d.lu && d.lu > Date.now())
    return toast(
      'Too many wrong attempts. Try again in ' + Math.ceil((d.lu - Date.now()) / 6e4) + ' min.',
    );
  if (!d.pw)
    return pwModal(
      d,
      'Create your password',
      'This account has no password yet. Choose one now. ' + pwMsg,
    );
  if ((await hashPw(pw, d.pw.s)) !== d.pw.h) {
    d.fl = (d.fl || 0) + 1;
    if (d.fl >= 5) {
      d.lu = Date.now() + 3e5;
      d.fl = 0;
    }
    commit();
    return toast('Incorrect email or password.');
  }
  if (d.must)
    return pwModal(d, 'Choose a new password', 'You signed in with a temporary password. ' + pwMsg);
  finish(d);
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-pw],[data-rp]');
  if (!b) return;
  if (b.dataset.pw === 'save') {
    const d = D.users.find((x) => x.email === b.dataset.e2),
      a = $('#np1').value,
      c = $('#np2').value;
    if (!d) return;
    if (!pwOk(a)) return toast(pwMsg);
    if (a !== c) return toast('The two passwords do not match.');
    const s = newSalt();
    d.pw = { s, h: await hashPw(a, s) };
    d.must = false;
    closeModal();
    finish(d);
    toast('Password saved.');
  } else if (b.dataset.pw === 'chg' && U) {
    const o = $('#cp0').value,
      a = $('#cp1').value,
      c = $('#cp2').value;
    if (U.pw && (await hashPw(o, U.pw.s)) !== U.pw.h)
      return toast('Current password is not correct.');
    if (!pwOk(a)) return toast(pwMsg);
    if (a !== c) return toast('The two passwords do not match.');
    const s = newSalt();
    U.pw = { s, h: await hashPw(a, s) };
    U.must = false;
    commit();
    render();
    toast('Password changed.');
  } else if (b.dataset.rp && U && U.role === 'Admin') {
    const u = D.users[+b.dataset.rp];
    if (!u) return;
    const t = prompt(
      'Temporary password for ' +
        u.name +
        ' (min. 8 characters, letters and numbers). They must change it when they next sign in.',
    );
    if (t == null) return;
    if (!pwOk(t)) return toast(pwMsg);
    const s = newSalt();
    u.pw = { s, h: await hashPw(t, s) };
    u.must = true;
    u.fl = 0;
    u.lu = 0;
    adminLog('Set a temporary password for ' + u.email);
    commit();
    render();
    toast('Temporary password set.');
  }
});

/* ===== user-editing ===== */
/* v10: admin can edit user details (including their own) */
function euModal(i) {
  const u = D.users[i];
  if (!u) return;
  let m = $('#modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'modal';
    document.body.appendChild(m);
  }
  m.className = 'ov';
  m.innerHTML =
    '<div class="mb"><h2>Edit details</h2><div class="g"><label>Full name<input id="eu_name" value="' +
    esc(u.name) +
    '"></label><label>Company email<input id="eu_em" type="email" value="' +
    esc(u.email) +
    '"></label><label>Role<select id="eu_role">' +
    ['Requester', 'Approver', 'Security', 'Admin']
      .map((r) => '<option' + (r === u.role ? ' selected' : '') + '>' + r + '</option>')
      .join('') +
    '</select></label><label>Department<input id="eu_dept" value="' +
    esc(u.dept) +
    '"></label><label>Title<input id="eu_title" value="' +
    esc(u.title) +
    '"></label></div><div class="row"><button class="btn" data-eus="' +
    i +
    '">Save</button><button class="btn o" data-a="mclose">Cancel</button></div></div>';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-eu],[data-eus]');
  if (!b || !U || U.role !== 'Admin') return;
  if (b.dataset.eu != null && b.dataset.eu !== '' && !b.dataset.eus) return euModal(+b.dataset.eu);
  const u = D.users[+b.dataset.eus];
  if (!u) return;
  const v = (x) => $('#eu_' + x).value.trim(),
    em = v('em').toLowerCase(),
    old = u.email;
  if (!v('name') || !v('dept')) return toast('Enter a name and department.');
  if (!okDomain(em)) return toast('Use a company email (@' + domOf() + ').');
  if (D.users.some((x) => x !== u && x.email === em))
    return toast('That email already belongs to someone else.');
  if (
    u.role === 'Admin' &&
    v('role') !== 'Admin' &&
    D.users.filter((x) => x.role === 'Admin' && x.active).length < 2
  )
    return toast('At least one active Admin is required.');
  u.name = v('name');
  u.email = em;
  u.role = v('role');
  u.dept = v('dept');
  u.title = v('title') || v('role');
  D.passes.forEach((p) => {
    let c = 0;
    if (p.byId === old) {
      p.byId = em;
      p.by = u.name;
      c = 1;
    }
    if (p.ap === old) {
      p.ap = em;
      p.apn = apName(em);
      c = 1;
    }
    if (c) seal(p);
  });
  if (u === U) {
    try {
      sessionStorage.setItem('egp_u', em);
    } catch (x) {}
  }
  adminLog('Edited details of ' + em);
  commit();
  closeModal();
  render();
  toast('Details saved.');
});

/* ===== qr-verify ===== */
/* v11: pop-up verification for QR scans, open to every role */
const _cm = window.closeModal;
window.closeModal = function () {
  if (window._cam) {
    window._cam.getTracks().forEach((x) => x.stop());
    window._cam = null;
  }
  _cm();
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-vfy]');
  if (!b || !U) return;
  let m = $('#modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'modal';
    document.body.appendChild(m);
  }
  m.className = 'ov';
  m.innerHTML =
    '<div class="mb"><h2>Verify a gate pass</h2><p class="note">Scan the QR code on the pass, or type the E-Pass No. to see whether it was approved.</p><div class="row" style="margin-top:0"><input id="gid" placeholder="e.g. TNN-2026-00001" style="flex:1;min-width:200px"><button class="btn" data-a="find">Find pass</button><button class="btn o" data-a="scan">Scan QR</button></div><video id="cam" playsinline style="display:none;width:100%;max-width:360px;border-radius:12px;margin-top:10px"></video><div class="row"><button class="btn o" data-a="mclose">Close</button></div></div>';
  setTimeout(() => {
    const x = $('#gid');
    if (x) x.focus();
  }, 50);
});

/* ===== qr-phone-camera ===== */
/* v12: phone-camera QR opens a verification pop-up */
const _qt = window.qrText,
  _hs = window.handleScan;
const b64u = (t) => btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
window.qrText = function (p) {
  const u = (D.cfg && D.cfg.url) || '';
  if (!u) return _qt(p);
  const al =
      (
        p.log
          .slice()
          .reverse()
          .find((l) => l.a === 'Approved') || {}
      ).t || '',
    c = (x) => String(x == null ? '' : x).replace(/\|/g, '/');
  const f = [
    p.id,
    ascii(p.to).slice(0, 40),
    p.items
      .map((i) => (i.q + ' ' + ascii(i.u) + ' ' + ascii(i.d)).trim())
      .join('; ')
      .slice(0, 110),
    ascii((p.tr + ' ' + p.pl).trim()).slice(0, 30),
    ascii(p.approver || '').slice(0, 40),
    ascii(al),
    p.rt === 'For return' ? 'by ' + p.rd : 'Not for return',
    p.status,
    core(p),
  ].map(c);
  return u.replace(/#.*$/, '') + '#v=' + b64u(f.join('|'));
};
function decodeV(raw) {
  const m = String(raw).match(/#v=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    let t = m[1].replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    const a = atob(t).split('|');
    if (a.length < 9) return null;
    return {
      id: a[0],
      to: a[1],
      items: a[2],
      truck: a[3],
      approver: a[4],
      aat: a[5],
      ret: a[6],
      st: a[7],
      chk: a[8],
    };
  } catch (e) {
    return null;
  }
}
window.handleScan = function (raw) {
  const d = decodeV(raw);
  if (d) return showV(d);
  _hs(raw);
};
function showV(d) {
  const live = (D.passes || []).find((x) => x.id === d.id && core(x) === d.chk);
  if (U && live && U.role === 'Security') {
    closeModal();
    return scanModal(live, {
      id: d.id,
      to: d.to,
      from: '',
      items: d.items,
      truck: d.truck,
      approver: d.approver,
      ret: d.ret,
      filed: '',
      chk: d.chk,
      aat: d.aat,
    });
  }
  const st = live ? live.status : d.st,
    ap = live ? live.approver || '' : d.approver,
    al = live
      ? (
          live.log
            .slice()
            .reverse()
            .find((l) => l.a === 'Approved') || {}
        ).t || ''
      : d.aat;
  const appr = !!ap && ['Approved', 'Released', 'Closed'].includes(st),
    rel = st === 'Released' || st === 'Closed';
  let cls, ic, big, sub;
  if (appr && st === 'Approved') {
    cls = 'ok';
    ic = '✓';
    big = 'APPROVED';
    sub = 'Approved by ' + esc(ap) + (al ? ' on ' + esc(al) : '');
  } else if (appr && st === 'Released') {
    cls = 'ok';
    ic = '✓';
    big = 'APPROVED · RELEASED';
    sub = 'Approved by ' + esc(ap) + (al ? ' on ' + esc(al) : '') + '. Items have left the gate.';
  } else if (appr) {
    cls = 'ok';
    ic = '✓';
    big = 'COMPLETED';
    sub = 'Approved by ' + esc(ap) + (al ? ' on ' + esc(al) : '') + '. Items returned.';
  } else if (st === 'Rejected') {
    cls = 'no';
    ic = '✕';
    big = 'REJECTED';
    sub = 'This pass was rejected. Do not release.';
  } else if (st === 'Voided') {
    cls = 'no';
    ic = '⊘';
    big = 'VOIDED';
    sub = 'This pass was cancelled. Do not release.';
  } else {
    cls = 'wa';
    ic = '…';
    big = 'NOT YET APPROVED';
    sub = 'Waiting for the department head or OIC. Do not release.';
  }
  const items = (d.items || '').split('; ').filter(Boolean),
    c = (l, v, w) =>
      '<div class="vc-c' +
      (w ? ' w' : '') +
      '"><small>' +
      l +
      '</small><div>' +
      (v || '–') +
      '</div></div>';
  const step = (l, on, n) =>
    '<div class="vc-s ' + (on ? 'd' : '') + '"><i>' + (on ? '✓' : n) + '</i>' + l + '</div>';
  let m = $('#modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'modal';
    document.body.appendChild(m);
  }
  m.className = 'ov';
  m.innerHTML =
    '<div class="mb"><div class="vc-top">Electronic Gate Pass · Tanauan Factory</div><div class="no" style="margin-top:2px">' +
    esc(d.id) +
    '</div>' +
    '<div class="vc-st ' +
    cls +
    '" role="status"><div class="vc-ic"><i>' +
    ic +
    '</i></div><div><b>' +
    big +
    '</b><span>' +
    sub +
    '</span></div></div>' +
    '<div class="vc-grid">' +
    c('Despatched to', esc(d.to), 1) +
    c('Truck / plate', esc(d.truck)) +
    c('Item status', esc(d.ret)) +
    c('Approved by', appr ? esc(ap) : 'Not yet approved') +
    c('Approved on', appr ? esc(al) : '–') +
    '</div>' +
    '<h3>Items</h3><table class="vc-it"><tbody>' +
    (items.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(x) + '</td></tr>').join('') ||
      '<tr><td></td><td>–</td></tr>') +
    '</tbody></table>' +
    (st === 'Rejected' || st === 'Voided'
      ? ''
      : '<div class="vc-tl">' +
        step('Submitted', 1, 1) +
        step('Approved', appr, 2) +
        step('Released', rel, 3) +
        '</div>') +
    '<p class="note" style="margin-top:12px">' +
    (live
      ? 'Checked against the live record in this system.'
      : 'Read from the QR code, which shows the status when it was made. Sign in to check the live record.') +
    '</p><div class="row"><button class="btn o" data-vclose="1">Close</button></div></div>';
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-vclose]')) {
    closeModal();
    if (/#v=/.test(location.hash))
      try {
        history.replaceState(null, '', location.pathname + location.search);
      } catch (x) {}
  }
});
window.addEventListener('hashchange', () => {
  const d = decodeV(location.hash);
  if (d) showV(d);
});

render();
if (/#v=/.test(location.hash)) {
  const d0 = decodeV(location.hash);
  if (d0) showV(d0);
}

/* ===== receiver-and-flow ===== */
/* v13: shared database, receiver, short QR, flow help */
const PUB_URL = '';

{
  const h = document.getElementById('hlogo');
  if (h) h.src = LOGO_M;
}
const setLive = (m, t) => {
  const l = $('#live');
  if (l) {
    l.className = 'live ' + m;
    l.textContent = t;
  }
};

/* ===== screens ===== */
/* screens */
const _lv = window.loginView;
window.loginView = function () {
  _lv();
  const b = document.querySelector('.lg-b');
  if (b) b.insertAdjacentHTML('afterbegin', '<img class="lgo" alt="Nestlé" src="' + LOGO_F + '">');
};
const _fm = window.form;
window.form = function () {
  return _fm()
    .replace(
      '<h2>New gate pass</h2>',
      '<h2>New gate pass</h2><p class="note" style="margin:-4px 0 14px">After you submit, your Department Head or OIC approves it. Security then checks the truck against the pass and releases it at the gate.</p>',
    )
    .replace(
      '<label>Trucker<input id="f_tr"></label>',
      '<label>Receiver name *<input id="f_rc" placeholder="Person who will receive the items"></label><label>Receiver contact / company<input id="f_rcc" placeholder="Phone or company"></label><label>Receiver email *<input id="f_rce" type="email" placeholder="Where the receipt confirmation is sent"></label><label>Trucker<input id="f_tr"></label>',
    );
};
const _sub = window.submit;
window.submit = function () {
  const v = (i) => (($('#' + i) || {}).value || '').trim(),
    rc = v('f_rc'),
    rcc = v('f_rcc'),
    rce = v('f_rce');
  if (!rc) return toast('Enter who will receive the items.');
  if (!MAIL_OK.test(rce)) return toast('Enter the receiver’s email. The confirmation is sent there when the items are released.');
  const n = D.passes.length;
  _sub();
  if (D.passes.length > n) {
    const p = D.passes[0];
    p.rc = rc;
    p.rcc = rcc;
      p.rce = rce;
    p.log[0].n = ((p.log[0].n || '') + ' Receiver: ' + rc).trim();
    seal(p);
    commit();
    render();
  }
};
const _dup = window.dup;
window.dup = function () {
  const p = D.passes.find((x) => x.id === S.view);
  _dup();
  if (p && $('#f_rc')) {
    $('#f_rc').value = p.rc || '';
    $('#f_rcc').value = p.rcc || '';
    $('#f_rce').value = p.rce || '';
  }
};
const rcLine = (p) => esc(p.rc) + (p.rcc ? ' · ' + esc(p.rcc) : '');
const rcHtml = (p) =>
  p.rc
    ? '<h3>Receiver</h3><div class="kv"><div><b>Name</b>' +
      esc(p.rc) +
      '</div><div><b>Contact / company</b>' +
      (esc(p.rcc) || '–') +
      '</div></div>'
    : '';
const _dt = window.detail;
window.detail = function (p) {
  const h = _dt(p);
  if (!p || !canView(p)) return h;
  return h
    .replace(
      '<div class="note">Electronic Gate Pass',
      () =>
        '<img class="plogo" alt="Nestlé" src="' +
        LOGO_F +
        '"><div class="note">Electronic Gate Pass',
    )
    .replace(
      /<div class="note"[^>]*>Scan at the gate<\/div>/,
      () => '<div class="qrcap">Scan to check approval</div>',
    )
    .replace(/<h3>(Items|References)<\/h3>/, (m, a) => rcHtml(p) + '<h3>' + a + '</h3>')
    .replace(
      /(Received above articles[^<]*)<\/div>/,
      (m, a) =>
        a + (p.rcv ? '<br><b style="color:var(--ink)">' + esc(p.rcv.by) + '</b> <small>' + esc(p.rcv.at) + '</small>' : '') + '</div>',
    );
};
const _sv = window.showV;
window.showV = function (d) {
  _sv(d);
  const p = D.passes.find((x) => x.id === d.id),
    g = document.querySelector('#modal .vc-grid');
  if (g && p && p.rc)
    g.insertAdjacentHTML(
      'afterbegin',
      '<div class="vc-c w"><small>Receiver</small><div>' + rcLine(p) + '</div></div>',
    );
};
const _sm = window.scanModal;
window.scanModal = function (p, q) {
  _sm(p, q);
  const k = document.querySelector('#modal .kv');
  if (k && p && p.rc)
    k.insertAdjacentHTML('afterbegin', '<div><b>Receiver</b>' + rcLine(p) + '</div>');
};
window.help = function () {
  const st = [
      ['Request', 'Staff files the pass: items, destination, receiver and truck.'],
      ['Approve', 'The Department Head or OIC reviews it. Nobody approves their own pass.'],
      ['Gate release', 'Security scans the QR, checks the items and truck, then releases.'],
      ['Return', 'For loaned items, Security scans again when they come back.'],
    ],
    w = [
      ['Requester', 'Files passes and prints the approved pass for the driver.'],
      ['Department Head / OIC', 'Approves or rejects passes from their department.'],
      ['Security guard', 'The only role that releases items at the gate and receives returns.'],
      ['Receiver', 'Named on the pass. Signs the printed copy when the items arrive.'],
      ['Anyone who scans', 'Sees whether the pass is approved. Cannot release anything.'],
    ];
  return (
    '<div class="card"><h2>How a gate pass moves</h2><div class="flow">' +
    st
      .map(
        (s, i) =>
          '<div class="fs"><i>' +
          (i + 1) +
          '</i><b>' +
          s[0] +
          '</b><span>' +
          s[1] +
          '</span></div>',
      )
      .join('') +
    '</div></div><div class="card"><h2>Who does what</h2><table><tbody>' +
    w.map((r) => '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td></tr>').join('') +
    '</tbody></table></div>'
  );
};

/* ===== short-qr ===== */
/* short QR: link + pass number only. The live record gives the answer */
window.qrText = (p) =>
  ((D.cfg && D.cfg.url) || PUB_URL || location.href.split('#')[0]) + '#' + p.id;
const _rd = window.render;
window.render = function () {
  _rd();
  const q = $('#qr'),
    p = S.view && D.passes.find((x) => x.id === S.view);
  if (q && p && window.QRCode) {
    q.innerHTML = '';
    new QRCode(q, {
      text: qrText(p),
      width: 138,
      height: 138,
      correctLevel: QRCode.CorrectLevel.L,
    });
  }
};
const PID = /^#([A-Za-z]{2,6}-\d{4}-\d{5})$/;
const liveD = (p) => ({
  id: p.id,
  to: p.to,
  items: p.items.map((i) => (i.q + ' ' + i.u + ' ' + i.d).trim()).join('; '),
  truck: (p.tr + ' ' + p.pl).trim(),
  approver: p.approver || '',
  aat: '',
  ret: p.rt === 'For return' ? 'by ' + p.rd : 'Not for return',
  st: p.status,
  chk: core(p),
});
function modalMsg(t) {
  let m = $('#modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'modal';
    document.body.appendChild(m);
  }
  m.className = 'ov';
  m.innerHTML =
    '<div class="mb"><h2 style="margin-bottom:8px">' +
    esc(t) +
    '</h2><div class="row"><button class="btn o" data-vclose="1">Close</button></div></div>';
}
function openHash() {
  const m = location.hash.match(PID);
  if (!m) return;
  if (DB.db && !DB.ready) return modalMsg('Checking the live record…');
  const p = D.passes.find((x) => x.id === m[1].toUpperCase());
  if (!p) return modalMsg('No pass ' + m[1].toUpperCase() + ' in this system. Do not release.');
  showV(liveD(p));
}
window.addEventListener('hashchange', openHash);
const _hs2 = window.handleScan;
window.handleScan = function (raw) {
  raw = String(raw || '').trim();
  const m = raw.match(/(?:^|#)([A-Za-z]{2,6}-\d{4}-\d{5})\s*$/);
  if (m) {
    const p = D.passes.find((x) => x.id === m[1].toUpperCase());
    if (!p) return toast('No pass with that number.');
    closeModal();
    return showV(liveD(p));
  }
  return _hs2(raw);
};
const _cm3 = window.closeModal;
window.closeModal = function () {
  _cm3();
  if (PID.test(location.hash))
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch (x) {}
};

/* ===== database-sync ===== */
/* shared database: one document per pass and per user, live on every device */
const DB = { db: null, ready: false, sync: {}, fl: {}, q: Promise.resolve(), t: null, lp: null };
const rawSave = Store.save;
Store.save = function (d) {
  if (DB.db && DB.ready) {
    clearTimeout(DB.t);
    DB.t = setTimeout(pushDb, 250);
    return true;
  }
  return rawSave(d);
};
function put(fn, k) {
  DB.q = DB.q
    .then(fn)
    .then(() => {
      delete DB.fl[k];
    })
    .catch(() => {
      DB.sync[k] = '?';
      delete DB.fl[k];
      toast(
        'Could not save to the shared database. Check the internet connection and the Firebase rules.',
      );
    });
}
function pushDb() {
  DB.t = null;
  if (!DB.db || !DB.ready) return;
  const want = {};
  D.passes.forEach((p) => (want['passes/' + p.id] = p));
  D.users.forEach((u) => (want['users/' + u.email] = u));
  want['meta/main'] = {
    seq: D.seq || {},
    cfg: D.cfg || {},
    admin: (D.admin || []).slice(-200),
    fb: (D.fb || []).slice(-100),
    lb: D.lastBackup || null,
  };
  Object.keys(want).forEach((k) => {
    const s = stab(want[k]);
    if (DB.sync[k] === s) return;
    const nw = k.indexOf('passes/') === 0 && !(k in DB.sync);
    DB.sync[k] = s;
    DB.fl[k] = want[k];
    put(async () => {
      if (nw) {
        let g = await DB.db.doc(k).get();
        if (g.exists) {
          const o = want[k];
          DB.sync[k] = null;
          delete DB.fl[k];
          do {
            o.id = nextNo();
            g = await DB.db.doc('passes/' + o.id).get();
          } while (g.exists);
          seal(o);
          if (S.view === k.slice(7)) S.view = o.id;
          DB.sync['passes/' + o.id] = stab(o);
          DB.fl['passes/' + o.id] = o;
          toast(
            'Pass number changed to ' + o.id + ' because another pass was filed at the same time.',
          );
          render();
          return DB.db.doc('passes/' + o.id).set(JSON.parse(stab(o)));
        }
      }
      return DB.db.doc(k).set(JSON.parse(s));
    }, k);
  });
  Object.keys(DB.sync).forEach((k) => {
    if (DB.sync[k] != null && !(k in want)) {
      DB.sync[k] = null;
      put(() => DB.db.doc(k).delete(), k);
    }
  });
}
const busy = () => {
  const a = document.activeElement;
  return (
    !!$('#modal') ||
    (S.tab === 'new' && !S.view) ||
    (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.id !== 'gs') ||
    ($('#pop') && $('#pop').style.display === 'block')
  );
};
function afterSnap(first) {
  if (U) U = D.users.find((x) => x.email === U.email && x.active) || null;
  if (!first && (!U || busy())) {
    DB.stale = 1;
    return;
  }
  const n = U ? pend() : 0;
  if (!first && DB.lp != null && n > DB.lp) toast('A new item needs your attention.');
  DB.lp = n;
  render();
}
document.addEventListener('focusout', () =>
  setTimeout(() => {
    if (DB.stale && DB.ready && !busy()) {
      DB.stale = 0;
      afterSnap();
    }
  }, 80),
);
function applyCol(k, s) {
  if (DB.t) {
    clearTimeout(DB.t);
    pushDb();
  }
  const col = k === 'p' ? 'passes' : 'users',
    key = (o) => (k === 'p' ? o.id : o.email),
    L = [];
  s.docs.forEach((d) => {
    const o = d.data(),
      kk = col + '/' + d.id;
    if (!(kk in DB.fl)) DB.sync[kk] = stab(o);
    L.push(DB.fl[kk] || JSON.parse(JSON.stringify(o)));
  });
  const ids = new Set(L.map(key));
  Object.keys(DB.fl).forEach((kk) => {
    if (kk.indexOf(col + '/') === 0 && DB.fl[kk] && !ids.has(kk.slice(col.length + 1)))
      L.push(DB.fl[kk]);
  });
  if (k === 'p') {
    L.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    D.passes = L;
  } else D.users = L.length ? L : seed().users;
  if (DB.ready) afterSnap();
}
function applyMeta(s) {
  if (s.exists && !DB.fl['meta/main']) {
    const m = s.data();
    DB.sync['meta/main'] = stab(m);
    D.seq = m.seq || {};
    D.cfg = m.cfg && Object.keys(m.cfg).length ? JSON.parse(JSON.stringify(m.cfg)) : undefined;
    D.admin = JSON.parse(JSON.stringify(m.admin || []));
    D.fb = JSON.parse(JSON.stringify(m.fb || []));
    D.lastBackup = m.lb ? JSON.parse(JSON.stringify(m.lb)) : null;
  }
  if (DB.ready) afterSnap();
}
const _dl2 = window.doLogin;
window.doLogin = async function () {
  if (DB.db && !DB.ready) return toast('Connecting to the shared database. Try again in a moment.');
  return _dl2();
};
window.addEventListener('pagehide', () => {
  if (DB.t) {
    clearTimeout(DB.t);
    pushDb();
  }
});

/* ===== password-reset ===== */
/* admin: reset a user's password (dialog instead of prompt) */
const _us = window.users;
window.users = function () {
  return _us().replace(/Set temp password/g, 'Reset password');
};
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('[data-rp]');
    if (!b) return;
    e.stopImmediatePropagation();
    if (!U || U.role !== 'Admin') return;
    const u = D.users[+b.dataset.rp];
    if (!u) return;
    let m = $('#modal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'modal';
      document.body.appendChild(m);
    }
    m.className = 'ov';
    m.innerHTML =
      '<div class="mb"><h2>Reset password</h2><p class="note">Set a temporary password for <b>' +
      esc(u.name) +
      '</b>. They must choose their own the next time they sign in. ' +
      pwMsg +
      '</p><label>Temporary password<input id="tp" type="text" autocomplete="off"></label><div class="row" style="margin-top:8px"><button class="btn o s" data-tpg="1">Generate one</button></div><div class="row"><button class="btn" data-tps="' +
      D.users.indexOf(u) +
      '">Save password</button><button class="btn o" data-a="mclose">Cancel</button></div></div>';
    setTimeout(() => {
      const x = $('#tp');
      if (x) x.focus();
    }, 50);
  },
  true,
);
document.addEventListener('click', async (e) => {
  if (e.target.closest('[data-tpg]')) {
    const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    $('#tp').value =
      [...crypto.getRandomValues(new Uint8Array(8))].map((x) => c[x % c.length]).join('') + '7a';
    return;
  }
  const s = e.target.closest('[data-tps]');
  if (!s || !U || U.role !== 'Admin') return;
  const u = D.users[+s.dataset.tps],
    t = $('#tp').value;
  if (!u) return;
  if (!pwOk(t)) return toast(pwMsg);
  const sl = newSalt();
  u.pw = { s: sl, h: await hashPw(t, sl) };
  u.must = true;
  u.fl = 0;
  u.lu = 0;
  adminLog('Reset password for ' + u.email);
  commit();
  closeModal();
  render();
  toast('Password reset. Give ' + u.name.split(' ')[0] + ' the temporary password.');
});
(async function () {
  let db = null;
  try {
    db = await openDb();
  } catch (e) {}
  const off = () => {
    DB.db = null;
    setLive('', 'This device only');
    openHash();
  };
  if (!db) return off();
  DB.db = db;
  setLive('', 'Connecting…');
  const got = {},
    mk = (k, s) => {
      if (s.metadata && s.metadata.fromCache) return;
      got[k] = 1;
      if (got.p && got.u && got.m && !DB.ready) {
        DB.ready = true;
        clearTimeout(tm);
        setLive('on', 'Live · shared');
        afterSnap(1);
        openHash();
      }
    };
  const tm = setTimeout(() => {
      if (!DB.ready) {
        off();
        toast('Could not reach the shared database. Changes stay on this device.');
      }
    }, 10000),
    er = () => {
      if (!DB.ready) {
        clearTimeout(tm);
        off();
      }
    };
  db.collection('passes').onSnapshot((s) => {
    applyCol('p', s);
    mk('p', s);
  }, er);
  db.collection('users').onSnapshot((s) => {
    applyCol('u', s);
    mk('u', s);
  }, er);
  db.doc('meta/main').onSnapshot((s) => {
    applyMeta(s);
    mk('m', s);
  }, er);
})();

/* ===== print-pdf ===== */
/* v14: reliable print, PDF download, and item names everywhere */
async function dl(name, data, type) {
  /* 1) platform save (needs the "downloads" capability when published) */
  try {
    const d = window.claude && (await claude.use('downloads'));
    if (d) {
      await d.save({ filename: name, data });
      return true;
    }
  } catch (e) {
    if (e && e.code === 'declined') return false;
    if (e && e.code === 'rejected_extension') return false;
  }
  /* 2) plain browser download (works when the file is opened from a computer or hosted normally) */
  try {
    const b =
      data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(a.href);
    }, 4000);
    return true;
  } catch (e) {
    return false;
  }
}

const money = (n) => (n ? Number(n).toLocaleString() : '');
function qrData(text) {
  return new Promise((res) => {
    try {
      const h = document.createElement('div');
      h.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(h);
      new QRCode(h, { text, width: 240, height: 240, correctLevel: QRCode.CorrectLevel.L });
      setTimeout(() => {
        let u = '';
        const c = h.querySelector('canvas'),
          i = h.querySelector('img');
        try {
          u = c ? c.toDataURL('image/png') : (i && i.src) || '';
        } catch (e) {}
        h.remove();
        res(u);
      }, 60);
    } catch (e) {
      res('');
    }
  });
}
const stamp = () => 'Printed ' + now() + ' by ' + (U ? U.name : '');

/* ---------- printable HTML (used by Print) ---------- */
async function passHtml(p) {
  const qr = await qrData(qrText(p)),
    R = Object.entries(p.refs || {}).filter((x) => x[1]);
  return (
    '<!doctype html><html><head><meta charset="utf-8"><title>' +
    esc(p.id) +
    '</title><style>@page{size:A4;margin:12mm}body{font:13px/1.4 Arial,Helvetica,sans-serif;color:#111;margin:0}h1{font-size:20px;margin:0}h3{font-size:13px;margin:16px 0 4px;border-bottom:1px solid #999;padding-bottom:2px}.top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.no{font-size:22px;font-weight:700}.g{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px}.g div b{display:block;font-size:10px;text-transform:uppercase;color:#555}table{width:100%;border-collapse:collapse}th,td{border:1px solid #888;padding:5px 6px;text-align:left;vertical-align:top}th{background:#eee;font-size:11px}.sg{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:46px}.sg div{display:flex;flex-direction:column;justify-content:flex-end;font-size:11px;text-align:center}.sg b{font-size:16px;border-bottom:1px solid #111;padding:0 4px 3px;min-height:22px}.sg span{padding-top:4px}.ft{margin-top:14px;font-size:10px;color:#666}</style></head><body>' +
    '<div class="top"><div><img src="' +
    LOGO_F +
    '" style="height:42px"><h1>Electronic Gate Pass</h1><div>Despatched at Tanauan Factory</div><div style="margin-top:8px">E-Pass No.</div><div class="no">' +
    esc(p.id) +
    '</div><div>Status: <b>' +
    esc(p.status) +
    '</b> | ' +
    esc(p.rt) +
    (p.rt === 'For return' ? ' | back by ' + esc(p.rd) : '') +
    '</div></div>' +
    (qr
      ? '<div style="text-align:center"><img src="' +
        qr +
        '" style="width:120px;height:120px"><div style="font-size:10px">Scan to check approval</div></div>'
      : '') +
    '</div>' +
    '<h3>Pass details</h3><div class="g"><div><b>Date filed</b>' +
    esc(p.at) +
    '</div><div><b>Prepared by</b>' +
    esc(p.by) +
    ' (' +
    esc(p.dept) +
    ')</div><div><b>Despatched to</b>' +
    esc(p.to) +
    '</div><div><b>Destination no.</b>' +
    (esc(p.no) || '-') +
    '</div><div><b>Receiver</b>' +
    (esc(p.rc) || '-') +
    (p.rcc ? ' | ' + esc(p.rcc) : '') +
    '</div><div><b>Trucker / plate</b>' +
    (esc((p.tr + ' ' + p.pl).trim()) || '-') +
    '</div><div><b>Order ref.</b>' +
    (esc((p.on + ' ' + p.od).trim()) || '-') +
    '</div><div><b>Approved by</b>' +
    (esc(p.approver) || '-') +
    '</div></div>' +
    (R.length
      ? '<h3>References</h3><div class="g">' +
        R.map((x) => '<div><b>' + esc(x[0]) + '</b>' + esc(x[1]) + '</div>').join('') +
        '</div>'
      : '') +
    '<h3>Items / materials</h3><table><thead><tr><th>#</th><th>Description</th><th>Other ref.</th><th>Qty</th><th>Unit</th><th>Amount (PHP)</th></tr></thead><tbody>' +
    p.items
      .map(
        (i, n) =>
          '<tr><td>' +
          (n + 1) +
          '</td><td>' +
          esc(i.d) +
          '</td><td>' +
          esc(i.r) +
          '</td><td>' +
          esc(i.q) +
          '</td><td>' +
          esc(i.u) +
          '</td><td>' +
          money(i.a) +
          '</td></tr>',
      )
      .join('') +
    '<tr><td></td><td colspan="4"><b>Total</b></td><td><b>' +
    money(amt(p)) +
    '</b></td></tr></tbody></table>' +
    '<div class="g" style="margin-top:8px"><div><b>Gross (kg)</b>' +
    (esc(p.gr) || '-') +
    '</div><div><b>Tare (kg)</b>' +
    (esc(p.ta) || '-') +
    '</div><div><b>Net (kg)</b>' +
    (esc(net(p)) || '-') +
    '</div></div>' +
    '<h3>Remarks</h3><div>' +
    (esc(p.rm) || '-') +
    '</div>' +
    '' +
    []
      .map(
        (l) =>
          '<div>' +
          esc(l.t) +
          ' | ' +
          esc(l.w) +
          ' | ' +
          esc(l.a) +
          (l.n ? ' - ' + esc(l.n) : '') +
          '</div>',
      )
      .join('') +
    '<div class="sg"><div><b>' +
    sigApprover(p).replace('&nbsp;', '') +
    '</b><span>Approved by (Head / OIC)</span>' +
    sigDate(p, 'a') +
    '</div><div><b>' +
    sigReceiver(p).replace('&nbsp;', '') +
    '</b><span>Received above articles in good order and condition - Name, signature, date</span>' +
    sigDate(p, 'r') +
    '</div></div><div class="ft">' +
    esc(stamp()) +
    '</div></body></html>'
  );
}

function reportHtml(a) {
  return (
    '<!doctype html><html><head><meta charset="utf-8"><title>Gate pass records</title><style>@page{size:A4 landscape;margin:10mm}body{font:11px Arial,sans-serif;color:#111}h1{font-size:16px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #888;padding:4px 5px;text-align:left;vertical-align:top}th{background:#eee}</style></head><body><h1>Gate pass records - Tanauan Factory</h1><div>' +
    a.length +
    ' record(s) | total declared value PHP ' +
    money(a.reduce((s, p) => s + amt(p), 0)) +
    ' | ' +
    esc(stamp()) +
    '</div><table><thead><tr><th>E-Pass No.</th><th>Date</th><th>Dept.</th><th>Despatched to</th><th>Items / materials</th><th>Item status</th><th>Status</th><th>By</th></tr></thead><tbody>' +
    a
      .map(
        (p) =>
          '<tr><td>' +
          esc(p.id) +
          '</td><td>' +
          esc(p.day) +
          '</td><td>' +
          esc(p.dept) +
          '</td><td>' +
          esc(p.to) +
          '</td><td>' +
          esc(itx(p)) +
          '</td><td>' +
          esc(p.rt) +
          (p.rt === 'For return' && p.rd ? ' (' + esc(p.rd) + ')' : '') +
          '</td><td>' +
          esc(p.status) +
          '</td><td>' +
          esc(p.by) +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table></body></html>'
  );
}

function printHtml(html) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  f.srcdoc = html;
  f.onload = () => {
    try {
      f.contentWindow.focus();
      f.contentWindow.print();
    } catch (e) {
      toast('Printing is blocked here. Use Download PDF instead.');
    }
    setTimeout(() => f.remove(), 60000);
  };
}

async function doPrint() {
  try {
    if (S.view) {
      const p = D.passes.find((x) => x.id === S.view);
      if (!p) return;
      printHtml(await passHtml(p));
    } else if (S.tab === 'recs') {
      printHtml(reportHtml(filt()));
    } else window.print();
    toast('Opening the print window. If nothing appears, use Download PDF.');
  } catch (e) {
    toast('Could not print. Use Download PDF instead.');
  }
}

/* ---------- PDF (works without a print dialog) ---------- */
const san = (t) =>
  String(t == null ? '' : t)
    .replace(/₱/g, 'PHP ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/·/g, '|')
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '?');
function imgSize(u) {
  return new Promise((r) => {
    const i = new Image();
    i.onload = () => r([i.naturalWidth, i.naturalHeight]);
    i.onerror = () => r(null);
    i.src = u;
  });
}
async function pdfPass(p) {
  const J = window.jspdf && window.jspdf.jsPDF;
  if (!J) throw new Error('pdf lib');
  const d = new J({ unit: 'mm', format: 'a4' }),
    W = 210,
    M = 14,
    CW = W - 2 * M;
  let y = M;
  const T = (t, x, yy, o) => d.text(san(t), x, yy, o);
  const need = (h) => {
    if (y + h > 285) {
      d.addPage();
      y = M;
    }
  };
  /* header */
  try {
    const sz = await imgSize(LOGO_F);
    if (sz) {
      const h = 14;
      d.addImage(LOGO_F, 'JPEG', M, y, (h * sz[0]) / sz[1], h);
    }
  } catch (e) {}
  const qr = await qrData(qrText(p));
  if (qr) {
    try {
      d.addImage(qr, 'PNG', W - M - 32, y, 32, 32);
      d.setFontSize(7);
      d.setFont('helvetica', 'normal');
      T('Scan to check approval', W - M - 16, y + 35, { align: 'center' });
    } catch (e) {}
  }
  y += 20;
  d.setFont('helvetica', 'bold');
  d.setFontSize(16);
  T('Electronic Gate Pass', M, y);
  y += 5;
  d.setFont('helvetica', 'normal');
  d.setFontSize(9);
  T('Despatched at Tanauan Factory', M, y);
  y += 8;
  d.setFontSize(8);
  T('E-Pass No.', M, y);
  y += 6;
  d.setFont('helvetica', 'bold');
  d.setFontSize(18);
  T(p.id, M, y);
  y += 6;
  d.setFont('helvetica', 'normal');
  d.setFontSize(9);
  T(
    'Status: ' + p.status + '  |  ' + p.rt + (p.rt === 'For return' ? ', back by ' + p.rd : ''),
    M,
    y,
  );
  y = Math.max(y + 6, M + 44);
  const sec = (t) => {
    need(14);
    d.setFont('helvetica', 'bold');
    d.setFontSize(10);
    T(t, M, y);
    d.setDrawColor(150);
    d.line(M, y + 1.5, W - M, y + 1.5);
    y += 6;
    d.setFont('helvetica', 'normal');
    d.setFontSize(9);
  };
  const kv = (rows) => {
    for (let i = 0; i < rows.length; i += 2) {
      const pair = rows.slice(i, i + 2);
      let h = 0;
      const parts = pair.map((r) => {
        const l = d.splitTextToSize(san(r[1] || '-'), CW / 2 - 6);
        h = Math.max(h, l.length * 4 + 4);
        return [r[0], l];
      });
      need(h);
      parts.forEach((pr, k) => {
        const x = M + (k * CW) / 2;
        d.setFontSize(7);
        d.setTextColor(100);
        T(pr[0].toUpperCase(), x, y);
        d.setTextColor(0);
        d.setFontSize(9);
        d.text(pr[1], x, y + 4);
      });
      y += h;
    }
  };
  sec('Pass details');
  kv([
    ['Date filed', p.at],
    ['Prepared by', p.by + ' (' + p.dept + ')'],
    ['Despatched to', p.to],
    ['Destination no.', p.no],
    ['Receiver', (p.rc || '') + (p.rcc ? ' | ' + p.rcc : '')],
    ['Trucker / plate', (p.tr + ' ' + p.pl).trim()],
    ['Order ref.', (p.on + ' ' + p.od).trim()],
    ['Approved by', p.approver],
  ]);
  const R = Object.entries(p.refs || {}).filter((x) => x[1]);
  if (R.length) {
    y += 2;
    sec('References');
    kv(R);
  }
  y += 2;
  sec('Items / materials');
  const cols = [
    [M, 8, '#'],
    [M + 8, 70, 'Description'],
    [M + 78, 30, 'Other ref.'],
    [M + 108, 20, 'Qty'],
    [M + 128, 20, 'Unit'],
    [M + 148, CW - 148, 'Amount (PHP)'],
  ];
  const head = () => {
    need(8);
    d.setFillColor(235, 235, 235);
    d.rect(M, y - 4, CW, 6, 'F');
    d.setFont('helvetica', 'bold');
    cols.forEach((c) => T(c[2], c[0] + 1, y));
    d.setFont('helvetica', 'normal');
    y += 5;
  };
  head();
  p.items.forEach((i, n) => {
    const v = [String(n + 1), i.d, i.r, i.q, i.u, money(i.a)],
      L = v.map((t, k) => d.splitTextToSize(san(t), cols[k][1] - 2)),
      h = Math.max(...L.map((l) => l.length)) * 4 + 2;
    if (y + h > 285) {
      d.addPage();
      y = M;
      head();
    }
    L.forEach((l, k) => d.text(l, cols[k][0] + 1, y));
    d.setDrawColor(200);
    d.line(M, y + h - 3, W - M, y + h - 3);
    y += h;
  });
  need(8);
  d.setFont('helvetica', 'bold');
  T('Total', M + 109, y);
  T(money(amt(p)) || '-', M + 149, y);
  d.setFont('helvetica', 'normal');
  y += 8;
  kv([
    ['Gross (kg)', String(p.gr || '')],
    ['Tare (kg)', String(p.ta || '')],
    ['Net (kg)', String(net(p) || '')],
    ['Remarks', p.rm],
  ]);
  y += 2;
  [].forEach((l) => {
    const t = d.splitTextToSize(
      san(l.t + ' | ' + l.w + ' | ' + l.a + (l.n ? ' - ' + l.n : '')),
      CW,
    );
    need(t.length * 4 + 1);
    d.text(t, M, y);
    y += t.length * 4;
  });
  need(40);
  y += 20;
  d.setDrawColor(0);
  d.line(M, y, M + 75, y);
  d.line(M + 100, y, W - M, y);
  d.setFontSize(8);
  T('Approved by (Head / OIC)', M + 37.5, y + 4, { align: 'center' });
  d.setFont('helvetica', 'bold');
  d.setFontSize(12);
  if (p.approver) T(p.approver, M + 37.5, y - 2, { align: 'center' });
  if (p.rcv) T(san(p.rcv.by), (M + 100 + W - M) / 2, y - 2, { align: 'center' });
  d.setFont('helvetica', 'normal');
  d.setFontSize(7);
  d.setTextColor(110);
  T('Date: ' + (apAt(p) ? san(apAt(p)) : '________'), M + 37.5, y + 8, { align: 'center' });
  T('Date: ' + (p.rcv ? san(p.rcv.at) : '________'), (M + 100 + W - M) / 2, y + 12, { align: 'center' });
  d.setTextColor(0);
  d.setFont('helvetica', 'normal');
  d.setFontSize(8);
  d.text(
    d.splitTextToSize(
      san('Received above articles in good order and condition - Name, signature, date'),
      CW - 100,
    ),
    (M + 100 + W - M) / 2,
    y + 4,
    { align: 'center' },
  );
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    d.setPage(i);
    d.setFontSize(7);
    d.setTextColor(120);
    T(stamp() + '  |  Page ' + i + ' of ' + n, M, 292);
    d.setTextColor(0);
  }
  return d;
}
async function pdfReport(a) {
  const J = window.jspdf && window.jspdf.jsPDF;
  if (!J) throw new Error('pdf lib');
  const d = new J({ unit: 'mm', format: 'a4', orientation: 'landscape' }),
    W = 297,
    M = 10,
    CW = W - 2 * M;
  let y = M + 4;
  d.setFont('helvetica', 'bold');
  d.setFontSize(13);
  d.text('Gate pass records - Tanauan Factory', M, y);
  y += 5;
  d.setFont('helvetica', 'normal');
  d.setFontSize(8);
  d.text(
    san(
      a.length +
        ' record(s) | total declared value PHP ' +
        money(a.reduce((s, p) => s + amt(p), 0)) +
        ' | ' +
        stamp(),
    ),
    M,
    y,
  );
  y += 6;
  const cols = [
    ['E-Pass No.', 32],
    ['Date', 20],
    ['Dept.', 24],
    ['Despatched to', 46],
    ['Items / materials', 80],
    ['Item status', 28],
    ['Status', 20],
    ['By', CW - 250],
  ];
  let xs = [],
    x = M;
  cols.forEach((c) => {
    xs.push(x);
    x += c[1];
  });
  const head = () => {
    d.setFillColor(235, 235, 235);
    d.rect(M, y - 4, CW, 6, 'F');
    d.setFont('helvetica', 'bold');
    cols.forEach((c, k) => d.text(c[0], xs[k] + 1, y));
    d.setFont('helvetica', 'normal');
    y += 5;
  };
  head();
  a.forEach((p) => {
    const v = [
        p.id,
        p.day,
        p.dept,
        p.to,
        itx(p),
        p.rt + (p.rt === 'For return' && p.rd ? ' (' + p.rd + ')' : ''),
        p.status,
        p.by,
      ],
      L = v.map((t, k) => d.splitTextToSize(san(t), cols[k][1] - 2)),
      h = Math.max(...L.map((l) => l.length)) * 3.6 + 2;
    if (y + h > 200) {
      d.addPage();
      y = M + 4;
      head();
    }
    L.forEach((l, k) => d.text(l, xs[k] + 1, y));
    d.setDrawColor(210);
    d.line(M, y + h - 3, W - M, y + h - 3);
    y += h;
  });
  return d;
}
/* the sign-in screen was drawn before the logo layer loaded: draw it again */
if (!U) {
  try {
    render();
  } catch (e) {}
}
async function doPdf() {
  try {
    let d, name;
    if (S.view) {
      const p = D.passes.find((x) => x.id === S.view);
      if (!p) return;
      d = await pdfPass(p);
      name = p.id + '.pdf';
    } else if (S.tab === 'recs') {
      const a = filt();
      d = await pdfReport(a);
      name = 'EGP-records-' + today() + '.pdf';
    } else return;
    if (await dl(name, d.output('blob'), 'application/pdf')) toast('PDF ready: ' + name);
  } catch (e) {
    toast('Could not create the PDF: ' + ((e && e.message) || 'error'));
  }
}

/* ===== service-worker ===== */
if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0)
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

/* ===== loading-help-tour ===== */
/* v15: loading screen, centred sign-in, help button, tour, richer help */
(function () {
  const L = document.getElementById('ldr');
  if (!L) return;
  const im = document.getElementById('ldi'),
    m = document.getElementById('ldm'),
    a = document.getElementById('lda');
  try {
    im.src = LOGO_F;
  } catch (e) {}
  let t0 = Date.now(),
    done = false,
    iv;
  const hide = () => {
    if (done) return;
    done = true;
    clearInterval(iv);
    L.classList.add('x');
    setTimeout(() => L.remove(), 500);
  };
  document.getElementById('ldc').onclick = hide;
  iv = setInterval(() => {
    if (done) return;
    const lv = document.getElementById('live'),
      tx = lv ? lv.textContent : '';
    if (navigator.onLine === false) {
      L.classList.add('off');
      m.textContent = 'No internet connection. The system needs internet to show live records.';
      a.hidden = false;
      return;
    }
    if (L.classList.contains('off')) {
      L.classList.remove('off');
      m.textContent = 'Loading E-Gate Pass…';
      a.hidden = true;
      t0 = Date.now();
    }
    if (/live|device/i.test(tx)) {
      hide();
      return;
    }
    if (Date.now() - t0 > 8000) {
      m.textContent = 'Still loading… please check your internet connection.';
      a.hidden = false;
    }
  }, 300);
  window.addEventListener('online', () => {
    t0 = Date.now();
  });
})();
const _lv15 = window.loginView;
window.loginView = function () {
  _lv15();
  const pw = document.getElementById('pw'),
    em = document.getElementById('em');
  if (em) {
    em.setAttribute('autocapitalize', 'off');
    em.setAttribute('autocorrect', 'off');
    em.setAttribute('inputmode', 'email');
    em.setAttribute('enterkeyhint', 'next');
  }
  if (pw && !pw.parentNode.classList.contains('pwwrap')) {
    const w = document.createElement('span');
    w.className = 'pwwrap';
    pw.parentNode.insertBefore(w, pw);
    w.appendChild(pw);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'eye';
    b.setAttribute('aria-label', 'Show or hide password');
    b.textContent = 'Show';
    b.onclick = () => {
      const s = pw.type === 'password';
      pw.type = s ? 'text' : 'password';
      b.textContent = s ? 'Hide' : 'Show';
    };
    w.appendChild(b);
  }
};
const _dl15 = window.doLogin;
window.doLogin = async function () {
  const b = document.querySelector('[data-a=login]');
  if (b) {
    b.disabled = true;
    b.dataset.t = b.textContent;
    b.textContent = 'Signing in…';
  }
  try {
    return await _dl15.apply(this, arguments);
  } finally {
    if (b && b.isConnected) {
      b.disabled = false;
      b.textContent = b.dataset.t || 'Sign in';
    }
  }
};
const TOUR = [
  [
    'Welcome to E-Gate Pass',
    'This system records every item that leaves the factory. This short tour shows you where things are.',
  ],
  [
    'The tabs',
    'The tabs under the logo are your main pages. On a phone, slide them left and right to see all of them.',
  ],
  [
    'Search',
    'Use the search box to find a pass. Type the pass number, a name, a place or an item.',
  ],
  [
    'The ? button',
    'Tap the round ? button at the bottom right at any time. It opens Help with simple steps.',
  ],
  [
    'Sign out',
    'When you finish, tap Sign out at the top, especially on a shared phone or computer.',
  ],
];

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-tour]')) tour(0);
  if (e.target.closest('#hfab')) {
    S.tab = 'help';
    S.view = null;
    render();
  }
});
const _r15 = window.render;
window.render = function () {
  _r15.apply(this, arguments);
  document.body.classList.toggle('is-login', !U);
  if (U && !document.getElementById('hfab')) {
    const b = document.createElement('button');
    b.id = 'hfab';
    b.type = 'button';
    b.textContent = '?';
    b.setAttribute('aria-label', 'Help');
    document.body.appendChild(b);
  }
  let seen = 0;
  try {
    seen = localStorage.getItem('egate_tour');
  } catch (e) {}
  if (U && !seen && !window._tourShown) {
    window._tourShown = 1;
    setTimeout(() => tour(0), 700);
  }
};
const _h15 = window.help;
window.help = function () {
  const R = U ? U.role : 'Requester',
    G =
      {
        Requester: [
          'Tap “New pass”.',
          'Choose the approver. Names that are greyed out are not available.',
          'Type who the items are going to.',
          'Add each item: what it is, how many, and the unit (for example 10 – box).',
          'Choose “For return” if the items will come back. Choose “Not for return” if they will not.',
          'Press “Submit for approval”.',
          'Open “My passes” to see the status.',
          'When the pass is Approved, open it and press “Download PDF” or “Print”. Give it to the driver.',
        ],
        Approver: [
          'Open “Approvals”. These are the passes waiting for you.',
          'Tap a pass to open it.',
          'Read the items, the quantity and where they are going.',
          'Press Approve if everything is correct. Or reject it and write the reason.',
        ],
        Security: [
          'Open “Gate check”.',
          'Scan the QR code on the pass, or type the pass number.',
          'Check the items and the truck. They must match the pass.',
          'Press the Release button. The items may leave.',
          'When loaned items come back, scan the pass again and receive them.',
        ],
        Admin: [
          'Open “Users” to add a person. Choose their role and give a temporary password.',
          'To reset a password, open the person and choose reset. They will choose a new one when they sign in.',
          'Open “Records & reports” to search passes and download a PDF or CSV.',
          'Open “Backup & integrity” and download a backup often.',
        ],
      }[R] || [];
  const F = [
    [
      'I forgot my password',
      'Ask the system Admin to reset it. You will choose a new password when you sign in.',
    ],
    [
      'I cannot see my pass',
      'Use the search box and type the pass number. Check you are signed in with your own account.',
    ],
    [
      'How do I print the pass?',
      'Open the pass and press “Download PDF” or “Print”. If Print does nothing, use “Download PDF”.',
    ],
    [
      'How do I install the app on my phone?',
      'Android: open the link in Chrome, tap the ⋮ menu, then “Install app”. iPhone: open it in Safari, tap Share, then “Add to Home Screen”. Computer: click the install icon at the end of the address bar.',
    ],
    [
      'The screen says no internet',
      'The system needs internet to show live records. Check your Wi-Fi or mobile data. It will reload when the connection comes back.',
    ],
    [
      'I made a mistake on a pass',
      'Tell your approver or the Admin. A wrong pass can be voided, then you make a new one.',
    ],
  ];
  const S2 = [
    ['Pending', 'Waiting for the approver.'],
    ['Approved', 'The approver said yes. The items may go to the gate.'],
    ['Released', 'Security let the items leave.'],
    ['Closed', 'The pass is finished. Loaned items have come back.'],
    ['Rejected', 'The approver said no. See the reason.'],
    ['Voided', 'Cancelled. It cannot be used.'],
  ];
  return (
    '<div class="card"><h2>How to use the system: ' +
    R +
    '</h2>' +
    G.map((t, i) => '<div class="gd"><i>' + (i + 1) + '</i><span>' + t + '</span></div>').join('') +
    '<p style="margin-top:12px"><button class="btn o s" data-tour="1">Show the welcome tour again</button></p></div>' +
    '<div class="card"><h2>What does the status mean?</h2><div class="stl">' +
    S2.map((s) => '<div><b>' + s[0] + '</b><br>' + s[1] + '</div>').join('') +
    '</div></div>' +
    '<div class="card faq"><h2>Questions and answers</h2><input id="hq" type="search" placeholder="Search help, for example: password"><div id="hl">' +
    F.map((f) => '<details><summary>' + f[0] + '</summary><p>' + f[1] + '</p></details>').join('') +
    '</div><p style="margin-top:12px"><b>Still need help?</b> Ask your department head or the system Admin.</p></div>' +
    _h15()
  );
};
document.addEventListener('input', (e) => {
  if (e.target.id !== 'hq') return;
  const q = e.target.value.toLowerCase();
  document.querySelectorAll('#hl details').forEach((d) => {
    d.style.display = d.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
});

/* ===== settings ===== */
/* v16: professional settings and admin users */
const _st16 = window.settings;
window.settings = function () {
  try {
    const h = _st16(),
      m = h.match(/^\s*<div class="card"><h2>Settings<\/h2>([\s\S]*)<\/div>\s*$/);
    if (!m) return h;
    const M = {
      Profile: [IC.user, 'Profile', 'Your account details'],
      Password: [IC.lock, 'Security', 'Change your password'],
      Display: [IC.palette, 'Appearance', 'Text size and colour theme'],
      'When I sign in': [IC.set, 'Preferences', 'What happens when you open the system'],
      'System rules': [IC.building, 'System rules', 'Rules that apply to the whole system'],
      'Demo data': [IC.db, 'Data', 'Sample and test data'],
    };
    const P = m[1]
      .split('<h3>')
      .slice(1)
      .map((p) => {
        const i = p.indexOf('</h3>');
        return [p.slice(0, i), p.slice(i + 5)];
      });
    let a = window._sec || 0;
    if (a >= P.length) a = 0;
    const ini = U.name
        .split(' ')
        .map((x) => x[0])
        .slice(0, 2)
        .join('')
        .toUpperCase(),
      mt = (s) => M[s[0]] || ['•', s[0], ''];
    return (
      '<div class="set"><div class="setnav">' +
      P.map(
        (s, i) =>
          '<button data-sec="' +
          i +
          '" class="' +
          (i === a ? 'on' : '') +
          '"><span class="ni">' +
          mt(s)[0] +
          '</span>' +
          mt(s)[1] +
          '</button>',
      ).join('') +
      '</div><div>' +
      P.map(
        (s, i) =>
          '<div class="card setsec ' +
          (i === a ? 'on' : '') +
          '" data-i="' +
          i +
          '"><h2>' +
          mt(s)[1] +
          '</h2><p class="sub">' +
          mt(s)[2] +
          '</p>' +
          (i === 0
            ? '<div class="avr"><span class="av">' +
              ini +
              '</span><div><b>' +
              esc(U.name) +
              '</b><small>' +
              U.role +
              ' · ' +
              esc(U.dept) +
              '</small></div></div>'
            : '') +
          s[1] +
          '</div>',
      ).join('') +
      '</div></div>'
    );
  } catch (e) {
    return _st16();
  }
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sec]');
  if (!b) return;
  window._sec = +b.dataset.sec;
  document.querySelectorAll('.setnav button').forEach((x) => x.classList.toggle('on', x === b));
  document
    .querySelectorAll('.setsec')
    .forEach((x) => x.classList.toggle('on', +x.dataset.i === window._sec));
});
function polish16() {
  try {
    if (S.tab !== 'users' || S.view) return;
    const t = document.querySelector('main .sc table');
    if (!t || t.dataset.p) return;
    t.dataset.p = 1;
    t.querySelectorAll('tbody tr').forEach((r) => {
      const c = r.children,
        n = c[0].textContent.trim(),
        ro = c[2].textContent.trim(),
        ac = c[5].textContent,
        off = /Disabled/.test(ac),
        aw = /Away/.test(ac);
      const bt = [...c[6].querySelectorAll('button')],
        d = document.createElement('div');
      d.className = 'ua';
      bt.forEach((b) => d.appendChild(b));
      c[0].innerHTML =
        '<div class="uc"><i>' +
        esc(
          n
            .split(' ')
            .map((x) => x[0])
            .slice(0, 2)
            .join('')
            .toUpperCase(),
        ) +
        '</i><b>' +
        esc(n) +
        '</b></div>';
      c[2].innerHTML = '<span class="rc r' + esc(ro) + '">' + esc(ro) + '</span>';
      c[5].innerHTML =
        '<span class="ust ' +
        (off ? 'off' : aw ? 'away' : '') +
        '">' +
        (off ? 'Disabled' : aw ? 'Away' : 'Active') +
        '</span>';
      c[6].innerHTML = '';
      c[6].appendChild(d);
    });
  } catch (e) {}
}
const _r16 = window.render;
window.render = function () {
  _r16.apply(this, arguments);
  polish16();
};

/* ===== navigation ===== */
/* v18 round 1: one icon set, sidebar (desktop), bottom bar (phone), breadcrumbs */
const IC = {};
(function () {
  const P = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    new: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    mine: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    appr: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    all: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    gate: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    recs: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>',
    log: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users:
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .7 3.5 2.6 3.5 5.5"/>',
    safe: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>',
    set: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    palette:
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    building: '<path d="M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2"/>',
    db: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/>',
    chev: '<path d="M15 6l-6 6 6 6"/>',
    dot: '<circle cx="12" cy="12" r="3"/>',
  };
  for (const k in P)
    IC[k] =
      '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      P[k] +
      '</svg>';
})();
function polish18() {
  try {
    try {
      document.body.classList.toggle('sbc', localStorage.getItem('egate_sbc') === '1');
    } catch (e) {}
    const nav = document.getElementById('tabs');
    if (!nav || !U) return;
    nav.querySelectorAll('.tab').forEach((b) => {
      if (b.querySelector('.ic')) return;
      const t = b.textContent.trim();
      b.title = t;
      b.innerHTML = (IC[b.dataset.t] || IC.dot) + '<span class="tl">' + esc(t) + '</span>';
    });
    if (!nav.querySelector('.sbh')) {
      nav.insertAdjacentHTML(
        'afterbegin',
        '<div class="sbh"><img src="' +
          LOGO_F +
          '" alt="Nestlé"><div class="sbn"><b>E-Gate Pass</b><small>Tanauan Factory</small></div><button type="button" class="sbt" aria-label="Collapse or expand menu">' +
          IC.chev +
          '</button></div>',
      );
      nav.insertAdjacentHTML(
        'beforeend',
        '<div class="sbs"></div><div class="sbu"><span class="av">' +
          esc(
            U.name
              .split(' ')
              .map((x) => x[0])
              .slice(0, 2)
              .join('')
              .toUpperCase(),
          ) +
          '</span><div class="meta"><b>' +
          esc(U.name) +
          '</b><small>' +
          esc(U.role) +
          '</small></div><button type="button" class="btn o s" id="sbo">Sign out</button></div>',
      );
    }
    let bc = document.getElementById('bc');
    if (!bc) {
      const h = document.querySelector('header.top');
      bc = document.createElement('div');
      bc.id = 'bc';
      h.insertBefore(bc, h.querySelector('.sbx'));
    }
    const on = nav.querySelector('.tab.on .tl');
    bc.innerHTML =
      (on ? esc(on.textContent) : 'Home') +
      (S.view ? ' <span>›</span> <b>' + esc(S.view) + '</b>' : '');
  } catch (e) {}
}
document.addEventListener('click', (e) => {
  if (e.target.closest('.sbt')) {
    try {
      const c = document.body.classList.toggle('sbc');
      localStorage.setItem('egate_sbc', c ? '1' : '0');
    } catch (x) {}
  }
  if (e.target.closest('#sbo')) {
    const b = document.querySelector('#who [data-a=logout]');
    if (b) b.click();
  }
});
const _r18 = window.render;
window.render = function () {
  _r18.apply(this, arguments);
  polish18();
};
if (typeof U !== 'undefined' && U) polish18();

/* ===== photos-interface ===== */
/* v19: photo proof, arrow tour, interface settings */
let _ph = [];
function phComp(f) {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => {
      const i = new Image();
      i.onload = () => {
        const k = Math.min(1, 900 / Math.max(i.width, i.height)),
          c = document.createElement('canvas');
        c.width = Math.round(i.width * k);
        c.height = Math.round(i.height * k);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.6));
      };
      i.onerror = () => res('');
      i.src = r.result;
    };
    r.onerror = () => res('');
    r.readAsDataURL(f);
  });
}
function phDraw() {
  const g = document.getElementById('phg');
  if (g)
    g.innerHTML =
      '<datalist id="phl"></datalist>' +
      (_ph
        .map(
          (x, i) =>
            '<figure><img src="' +
            x.d +
            '" data-phv="' +
            i +
            '" alt="Photo ' +
            (i + 1) +
            '"><button type="button" class="phx" data-phx="' +
            i +
            '" aria-label="Remove photo">×</button><input class="phc" data-phc="' +
            i +
            '" list="phl" value="' +
            esc(x.c || '') +
            '" placeholder="Which item is this?" aria-label="Item shown in photo ' +
            (i + 1) +
            '"></figure>',
        )
        .join('') || '<p class="note">No photos yet.</p>');
}
function uiGet() {
  try {
    return JSON.parse(localStorage.getItem('egate_ui') || '{}');
  } catch (e) {
    return {};
  }
}
function applyUi() {
  const u = uiGet(),
    b = document.body;
  b.classList.toggle('ui-compact', u.den === 'c');
  b.classList.toggle('ui-nomo', !!u.nomo);
  b.classList.toggle('ui-hc', !!u.hc);
  b.classList.toggle('ui-nofab', u.fab === 0);
  if (u.acc) document.documentElement.style.setProperty('--acc', u.acc);
  else document.documentElement.style.removeProperty('--acc');
}
function polish19() {
  try {
    applyUi();
    if (S.tab === 'new' && !S.view) {
      const it = document.getElementById('items');
      if (it && !document.getElementById('phbox')) {
        const need = !(D.cfg && D.cfg.ph === false);
        (it.closest('.sc') || it.closest('table')).insertAdjacentHTML(
          'afterend',
          '<div id="phbox"><h3>Photo proof <small>(' +
            (need ? 'required' : 'optional') +
            ')</small></h3><p class="note">Take clear photos of the items before you submit, and write which item each photo shows. The approver will see them when checking the pass. Up to 4 photos.</p><div class="phg" id="phg"></div><div class="row"><button type="button" class="btn o" id="phcam">Take photo</button><button type="button" class="btn o" id="phgal">Choose from gallery</button></div><input type="file" id="phi1" accept="image/*" capture="environment" hidden><input type="file" id="phi2" accept="image/*" multiple hidden></div>',
        );
        phDraw();
      }
    }
  } catch (e) {}
}
const _sb19 = window.submit;
window.submit = function () {
  if (document.getElementById('phbox') && !(D.cfg && D.cfg.ph === false) && !_ph.length)
    return toast('Add at least one photo of the items first.');
  if (_ph.some((x) => !(x.c || '').trim())) return toast('Write which item each photo shows.');
  const n = D.passes.length,
    top = D.passes[0],
    r = _sb19.apply(this, arguments);
  if (_ph.length && D.passes.length > n && D.passes[0] !== top) {
    const p = D.passes[0];
    p.ph = _ph.map((x) => ({ d: x.d, c: (x.c || '').trim() }));
    try {
      seal(p);
    } catch (e) {}
    _ph = [];
    commit();
    render();
  }
  return r;
};
const _dt19 = window.detail;
window.detail = function (p) {
  const h = _dt19(p);
  try {
    if (!p || h.indexOf('<h3>Items</h3>') < 0) return h;
    const ph = p.ph || [];
    return h.replace(
      '<h3>Items</h3>',
      (ph.length
        ? '<h3>Photo proof (' +
          ph.length +
          ')</h3><div class="phg">' +
          ph
            .map((x, i) => {
              const d = typeof x === 'string' ? x : x.d,
                c = typeof x === 'string' ? '' : x.c || '';
              return (
                '<figure><img src="' +
                d +
                '" alt="' +
                esc(c || 'Photo ' + (i + 1)) +
                '" data-phv="' +
                i +
                '"><figcaption>' +
                esc(c || 'Item not named') +
                '</figcaption></figure>'
              );
            })
            .join('') +
          '</div><p class="note">Tap a photo to enlarge it.</p>'
        : '<h3>Photo proof</h3><p class="note">No photo was attached to this pass.</p>') +
        '<h3>Items</h3>',
    );
  } catch (e) {
    return h;
  }
};
document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.closest('#phcam')) document.getElementById('phi1').click();
  else if (t.closest('#phgal')) document.getElementById('phi2').click();
  const x = t.closest('[data-phx]');
  if (x) {
    _ph.splice(+x.dataset.phx, 1);
    phDraw();
  }
  const v = t.closest('[data-phv]');
  if (v) {
    const p = D.passes.find((z) => z.id === S.view),
      it = (p && p.ph && p.ph[+v.dataset.phv]) || _ph[+v.dataset.phv],
      src = typeof it === 'string' ? it : it && it.d,
      cap = (it && it.c) || '';
    if (src) {
      const o = document.createElement('div');
      o.id = 'lb';
      o.innerHTML =
        '<img src="' +
        src +
        '" alt="Photo">' +
        (cap ? '<div class="lbc">' + esc(cap) + '</div>' : '') +
        '<button type="button" aria-label="Close">×</button>';
      o.onclick = () => o.remove();
      document.body.appendChild(o);
    }
  }
  const b = t.closest('[data-ui]');
  if (b) {
    const [k, v2] = b.dataset.ui.split(':');
    if (k === 'ph') {
      D.cfg = D.cfg || {};
      D.cfg.ph = v2 === '1';
      commit();
      render();
      return;
    }
    if (k === 'reset') {
      try {
        localStorage.removeItem('egate_ui');
        localStorage.removeItem('egate_sbc');
      } catch (z) {}
    } else if (k === 'sbc') {
      try {
        localStorage.setItem('egate_sbc', v2);
      } catch (z) {}
    } else {
      const u = uiGet();
      if (k === 'acc') u.acc = v2;
      else if (k === 'den') u.den = v2;
      else if (k === 'hc') u.hc = v2 === '1';
      else if (k === 'nomo') u.nomo = v2 === '1';
      else if (k === 'fab') u.fab = +v2;
      try {
        localStorage.setItem('egate_ui', JSON.stringify(u));
      } catch (z) {}
    }
    applyUi();
    render();
  }
});
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id !== 'phi1' && t.id !== 'phi2') return;
  for (const f of [...t.files]) {
    if (_ph.length >= 4) {
      toast('You can add up to 4 photos.');
      break;
    }
    const d = await phComp(f);
    if (!d) {
      toast('That photo could not be read.');
      continue;
    }
    if (_ph.reduce((n, x) => n + x.d.length, 0) + d.length > 420000) {
      toast('Photos are too large. Remove one first.');
      break;
    }
    _ph.push({ d: d, c: '' });
  }
  t.value = '';
  phDraw();
});
/* arrow tour */
function tsteps() {
  const R = U.role,
    q = (s) => {
      const e = document.querySelector(s);
      return e && e.offsetWidth ? e : null;
    },
    wide = innerWidth >= 1024,
    own = {
      Requester: [
        'nav#tabs [data-t=new]',
        'Make a new pass',
        'Tap here to make a gate pass. Add the items and take photos of them first.',
      ],
      Approver: [
        'nav#tabs [data-t=appr]',
        'Your approvals',
        'Passes waiting for you are here. Open one, look at the photos, then approve or reject.',
      ],
      Security: [
        'nav#tabs [data-t=gate]',
        'Gate check',
        'Scan the QR code or type the pass number here before the items leave.',
      ],
      Admin: ['nav#tabs [data-t=users]', 'Users', 'Add people and choose their roles here.'],
    }[R],
    st = [
      [
        null,
        'Welcome to E-Gate Pass',
        'This system records every item that leaves the factory. Follow the arrows to see where things are.',
      ],
      [
        'nav#tabs',
        'The menu',
        wide
          ? 'All the pages are in this menu on the left.'
          : 'All the pages are in this bar at the bottom. Slide it sideways to see more.',
      ],
    ];
  if (own) st.push(own);
  st.push(
    ['.sbx', 'Search', 'Type a pass number, a name, a place or an item name to find a pass fast.'],
    ['#who .pill', 'Your to-do', 'This bell shows how many passes need you. Tap it to open them.'],
    ['#hfab', 'Help', 'Tap the ? button at any time for step-by-step help.'],
    [
      wide ? '.sbu' : '#who [data-a=logout]',
      'Your account',
      'Your name and role are here. Sign out when you finish, especially on a shared phone or computer.',
    ],
  );
  return st
    .filter((s) => !s[0] || q(s[0]))
    .map((s) => ({ el: s[0] ? q(s[0]) : null, t: s[1], p: s[2] }));
}
function tour(i) {
  i = i || 0;
  const L = tsteps();
  if (!L.length) return;
  let o = document.getElementById('tour');
  if (!o) {
    o = document.createElement('div');
    o.id = 'tour';
    document.body.appendChild(o);
  }
  const s = L[i],
    last = i === L.length - 1,
    end = () => {
      try {
        const c = document.getElementById('tnv');
        if ((c && c.checked) || last) localStorage.setItem('egate_tour', '1');
      } catch (e) {}
      o.remove();
    };
  o.className = s.el ? 'tg' : '';
  o.innerHTML =
    '<div class="tsp"></div><div class="tar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V5M5 12l7-7 7 7"/></svg></div><div class="tb"><small>Step ' +
    (i + 1) +
    ' of ' +
    L.length +
    '</small><h3>' +
    s.t +
    '</h3><p>' +
    s.p +
    '</p><div class="tr"><label><input type="checkbox" id="tnv"><span>Don’t show again</span></label><span class="tbt">' +
    (i ? '<button class="btn o s" id="tbk">Back</button>' : '') +
    '<button class="btn o s" id="tsk">Skip</button><button class="btn s" id="tnx">' +
    (last ? 'Done' : 'Next') +
    '</button></span></div></div>';
  document.getElementById('tsk').onclick = end;
  document.getElementById('tnx').onclick = () => (last ? end() : tour(i + 1));
  const bk = document.getElementById('tbk');
  if (bk) bk.onclick = () => tour(i - 1);
  if (!s.el) return;
  const b = o.querySelector('.tb'),
    sp = o.querySelector('.tsp'),
    ar = o.querySelector('.tar'),
    r = s.el.getBoundingClientRect(),
    W = innerWidth,
    H = innerHeight,
    cw = b.offsetWidth,
    ch = b.offsetHeight,
    cx = r.left + r.width / 2,
    cy = r.top + r.height / 2,
    g = 64;
  let rot, bl, bt, ax, ay;
  sp.style.cssText =
    'left:' +
    (r.left - 6) +
    'px;top:' +
    (r.top - 6) +
    'px;width:' +
    (r.width + 12) +
    'px;height:' +
    (r.height + 12) +
    'px';
  if (r.bottom + g + ch < H) {
    rot = 0;
    bl = cx - cw / 2;
    bt = r.bottom + g;
    ax = cx - 18;
    ay = r.bottom + 10;
  } else if (r.top - g - ch > 0) {
    rot = 180;
    bl = cx - cw / 2;
    bt = r.top - g - ch;
    ax = cx - 18;
    ay = r.top - 46;
  } else if (r.right + g + cw < W) {
    rot = 270;
    bl = r.right + g;
    bt = cy - ch / 2;
    ax = r.right + 8;
    ay = cy - 18;
  } else {
    rot = 90;
    bl = r.left - g - cw;
    bt = cy - ch / 2;
    ax = r.left - 44;
    ay = cy - 18;
  }
  b.style.left = Math.max(12, Math.min(W - cw - 12, bl)) + 'px';
  b.style.top = Math.max(12, Math.min(H - ch - 12, bt)) + 'px';
  ar.style.cssText = 'left:' + ax + 'px;top:' + ay + 'px;transform:rotate(' + rot + 'deg)';
}
/* interface settings */
const _st19 = window.settings;
window.settings = function () {
  let h = _st19();
  try {
    if (h.indexOf('class="set"') < 0) return h;
    const n = (h.match(/data-sec="/g) || []).length,
      u = uiGet(),
      A = U.role === 'Admin',
      on = window._sec === n;
    let sb = '0';
    try {
      sb = localStorage.getItem('egate_sbc') || '0';
    } catch (e) {}
    const B = (k, v, l, a) =>
        '<button type="button" class="btn s ' +
        (a ? '' : 'o') +
        '" data-ui="' +
        k +
        ':' +
        v +
        '">' +
        l +
        '</button>',
      YN = (k, a) => B(k, '1', 'On', a) + B(k, '0', 'Off', !a);
    const card =
      '<div class="card setsec ' +
      (on ? 'on' : '') +
      '" data-i="' +
      n +
      '"><h2>Interface</h2><p class="sub">Change how the system looks on this device.</p>' +
      '<h3>Spacing</h3><div class="row">' +
      B('den', 'n', 'Comfortable', u.den !== 'c') +
      B('den', 'c', 'Compact', u.den === 'c') +
      '</div>' +
      '<h3>Menu on computers</h3><div class="row">' +
      B('sbc', '0', 'Expanded', sb !== '1') +
      B('sbc', '1', 'Icons only', sb === '1') +
      '</div>' +
      '<h3>Accent colour</h3><div class="row">' +
      [
        ['', 'Brown', '#6b5340'],
        ['#1f5fa8', 'Blue', '#1f5fa8'],
        ['#2e7d4f', 'Green', '#2e7d4f'],
        ['#37474f', 'Charcoal', '#37474f'],
      ]
        .map(
          (c) =>
            '<button type="button" class="sw ' +
            ((u.acc || '') === c[0] ? 'on' : '') +
            '" data-ui="acc:' +
            c[0] +
            '" style="background:' +
            c[2] +
            '" aria-label="' +
            c[1] +
            '"></button>',
        )
        .join('') +
      '</div>' +
      '<h3>High contrast text</h3><div class="row">' +
      YN('hc', !!u.hc) +
      '</div><h3>Reduce animations</h3><div class="row">' +
      YN('nomo', !!u.nomo) +
      '</div>' +
      '<h3>Help button (?)</h3><div class="row">' +
      B('fab', '1', 'Show', u.fab !== 0) +
      B('fab', '0', 'Hide', u.fab === 0) +
      '</div>' +
      (A
        ? '<h3>Photo proof (all users)</h3><div class="row">' +
          B('ph', '1', 'Required', !(D.cfg && D.cfg.ph === false)) +
          B('ph', '0', 'Optional', !!(D.cfg && D.cfg.ph === false)) +
          '</div><p class="sub">Requesters must attach photos before they can submit a pass.</p>'
        : '') +
      '<div class="row" style="margin-top:22px"><button type="button" class="btn o s" data-tour="1">Show the tour</button><button type="button" class="btn o s" data-ui="reset:1">Reset to default</button></div></div>';
    if (on) h = h.replace('class="on"', 'class=""').replace('card setsec on', 'card setsec');
    h = h.replace(
      '</button></div><div><div class="card setsec',
      '<button data-sec="' +
        n +
        '" class="' +
        (on ? 'on' : '') +
        '"><span class="ni">' +
        IC.set +
        '</span>Interface</button></div><div><div class="card setsec',
    );
    return h.replace(/<\/div><\/div><\/div>\s*$/, '</div>' + card + '</div></div>');
  } catch (e) {
    return h;
  }
};
const _r19 = window.render;
window.render = function () {
  _r19.apply(this, arguments);
  polish19();
};
applyUi();

/* ===== records-captions ===== */
/* v20: photo captions, richer records, icons */
const lgw = (p, re) => {
  const l = (p.log || [])
    .slice()
    .reverse()
    .find((x) => re.test(x.a || ''));
  return l ? l.w : '';
};
(function () {
  const P = {
    download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
    print:
      '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    out: '<path d="M7 17L17 7M9 7h8v8"/>',
    in: '<path d="M17 7L7 17M15 17H7V9"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    loop: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    cam: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13" r="3.5"/>',
    img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  };
  for (const k in P)
    IC[k] =
      '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      P[k] +
      '</svg>';
})();
function polish20() {
  try {
    const M = {
      pdf: 'download',
      print: 'print',
      back: 'chev',
      logout: 'logout',
      dup: 'copy',
      approve: 'check',
      reject: 'x',
      release: 'out',
      return: 'in',
    };
    document.querySelectorAll('button[data-a]').forEach((b) => {
      const k = M[b.dataset.a];
      if (!k || b.querySelector('.ic') || b.classList.contains('tab')) return;
      b.innerHTML = IC[k] + '<span>' + esc(b.textContent.replace(/^[←→↑↓\s]+/, '')) + '</span>';
    });
    [
      ['phcam', 'cam'],
      ['phgal', 'img'],
    ].forEach((a) => {
      const b = document.getElementById(a[0]);
      if (b && !b.querySelector('.ic'))
        b.innerHTML = IC[a[1]] + '<span>' + b.textContent + '</span>';
    });
    const CI = {
      Pending: 'log',
      Approved: 'check',
      Released: 'out',
      Closed: 'check',
      Rejected: 'x',
      Voided: 'ban',
    };
    document.querySelectorAll('.chip').forEach((c) => {
      if (c.querySelector('.ic')) return;
      const t = c.textContent.replace(/^[→●↺↑↓✓✕•\s]+/, '').trim();
      let k = null;
      for (const n in CI) if (c.classList.contains(n)) k = CI[n];
      if (!k && /return/i.test(t)) k = 'loop';
      if (/^OUT$/i.test(t)) k = 'out';
      if (/^IN$/i.test(t)) k = 'in';
      if (k) c.innerHTML = IC[k] + '<span>' + esc(t) + '</span>';
    });
  } catch (e) {}
}
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset && t.dataset.phc !== undefined && _ph[+t.dataset.phc])
    _ph[+t.dataset.phc].c = t.value;
});
document.addEventListener('focusin', (e) => {
  if (!(e.target.dataset && e.target.dataset.phc !== undefined)) return;
  const dl = document.getElementById('phl');
  if (dl)
    dl.innerHTML = [...document.querySelectorAll('#items .d')]
      .map((i) => i.value.trim())
      .filter((v, i, a) => v && a.indexOf(v) === i)
      .map((v) => '<option value="' + esc(v) + '">')
      .join('');
});
const _r20 = window.render;
window.render = function () {
  _r20.apply(this, arguments);
  polish20();
};
if (typeof U !== 'undefined' && U) polish20();

/* ===== dates and acknowledgment shown on the pass ===== */
function logAt(p, action) {
  return (p.log.slice().reverse().find((l) => l.a === action) || {}).t || '';
}
const apAt = (p) => logAt(p, 'Approved');
const sigApprover = (p) => (p.approver ? esc(p.approver) : '&nbsp;');
/* the receiver's name appears only after they confirm by email */
const sigReceiver = (p) => (p.rcv ? esc(p.rcv.by) : '&nbsp;');
/* dates sit on their own light line, under the signature label */
function sigDate(p, who) {
  const d = who === 'a' ? apAt(p) : p.rcv && p.rcv.at;
  return `<span style="display:block;margin-top:3px;font-size:11px;font-weight:400;color:#7a7168">Date: ${d ? esc(d) : '________'}</span>`;
}
const isFinished = (p) =>
  ['Closed', 'Rejected', 'Voided'].includes(p.status) || (p.status === 'Released' && p.rt !== 'For return');

/* ===== receipt confirmation by email, and release / return photos ===== */
// Google Apps Script web app that sends the email. If empty, the app opens a draft instead.
const MAILER_URL =
  'https://script.google.com/macros/s/AKfycbx-70lCXXCwVca9nx8lRzCdQa2O7zGh1Hym4TWwvd0bWmZsumbyFfrVcQoan7FT7Eys/exec';
const MAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passById = (id) => D.passes.find((x) => x.id === id);
function logPass(p, action, who) {
  p.log.push({ t: now(), ts: Date.now(), w: who || U.name + ' (' + U.title + ')', a: action, n: '' });
  seal(p);
  commit();
}
function dialog(html) {
  modalMsg('');
  $('#modal').innerHTML = '<div class="mb">' + html + '</div>';
}

/* --- email --- */
async function sendConfirm(p, kind) {
  if (!MAIL_OK.test(p.rce || '')) return toast('Enter the receiver’s email first.');
  p.tk = p.tk || newSalt();
  if (!MAILER_URL) return toast('Email is not set up.');
  try {
    const reply = await mailer({
      action: 'send',
      to: p.rce,
      kind,
      key: p.tk + kind,
      pass: {
        id: p.id, receiver: p.rc, company: p.rcc, destination: p.to, plate: [p.tr, p.pl].filter(Boolean).join(' '),
        department: p.dept, preparedBy: p.by,
        approvedAt: apAt(p),
        releasedAt: logAt(p, 'Released at gate'), approver: p.approver, returnType: p.rt, due: p.rd,
        items: p.items.map((i) => ({ d: i.d, q: i.q, u: i.u, r: i.r })),
      },
      photos: (kind === 'o' ? p.phOut : p.phIn) || [],
    });
    if (reply !== 'OK') throw new Error(reply.slice(0, 200) || 'No reply from the script');
    logPass(p, 'Confirmation email sent to ' + p.rce);
    toast('Email sent.');
  } catch (e) {
    console.error(e);
    seal(p);
    commit();
    dialog(
      `<h2>Email not sent</h2><p><b>${esc(String(e.message || e).slice(0, 300))}</b></p>
      <div class="row"><button class="btn o" data-vclose="1">Close</button></div>`,
    );
  }
  render();
}

/* --- read back what receivers confirmed on the Google page --- */
const mailer = async (data) =>
  (await (await fetch(MAILER_URL, { method: 'POST', body: JSON.stringify(data) })).text()).trim();
let syncing = false;
async function syncConfirms() {
  if (syncing || !U || !MAILER_URL) return;
  const wait = [];
  D.passes.forEach((p) => {
    if (!p.tk) return;
    if (!p.rcv) wait.push([p.id, 'rcv', p.tk + 'o']);
    if (!p.rcvRet && p.phIn) wait.push([p.id, 'rcvRet', p.tk + 'r']);
  });
  if (!wait.length) return;
  syncing = true;
  try {
    const found = JSON.parse(await mailer({ action: 'status', keys: wait.map((w) => w[2]) }));
    let shown = false;
    wait.forEach(([id, field, key]) => {
      const p = passById(id),
        c = found[key];
      if (!c || !p || p[field]) return;
      p[field] = c;
      logPass(p, (field === 'rcv' ? 'Receipt' : 'Return') + ' confirmed by email', c.by + ' (receiver)');
      shown = shown || S.view === id;
    });
    if (shown && !$('#modal')?.innerHTML) render();
  } catch (e) {
    console.warn('Confirmation check failed', e);
  }
  syncing = false;
}
setInterval(syncConfirms, 30000);
setTimeout(syncConfirms, 4000);

/* --- photos at release and return --- */
let shots = [];
async function shrink(file) {
  let d = await phComp(file);
  for (let size = 700; d.length > 120000 && size > 200; size -= 150) {
    const img = new Image();
    img.src = d;
    await img.decode();
    const c = document.createElement('canvas');
    const k = size / Math.max(img.width, img.height);
    c.width = img.width * k;
    c.height = img.height * k;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    d = c.toDataURL('image/jpeg', 0.55);
  }
  return d;
}
const thumbs = (a) =>
  (a || []).map((d) => `<img src="${esc(d)}" alt="Item photo" style="max-width:46%;margin:4px;border-radius:6px">`).join('');
const actNow = window.act;
window.act = function (a) {
  const p = passById(S.view);
  if ((a !== 'release' && a !== 'return') || !p || !U || !allowed(a, p)) return actNow(a);
  shots = [];
  const id = p.id;
  // wait, so the scan pop-up can close first
  setTimeout(() =>
    dialog(
      `<h2>${a === 'release' ? 'Release' : 'Return'} photos: ${esc(id)}</h2><p class="note">Take up to 2 photos of the materials.</p>
      <input type="file" id="shot" accept="image/*" capture="environment"><div id="shots"></div>
      ${p.rce ? `<p class="note">After this, the confirmation email is sent to <b>${esc(p.rce)}</b> automatically.</p>` : a === 'release' ? '<label>Receiver email (required)<input id="rl_em" type="email"></label>' : ''}
      <div class="row"><button class="btn" data-x="${a}" data-id="${esc(id)}">Save and ${a === 'release' ? 'release' : 'mark returned'}</button>
      <button class="btn o" data-vclose="1">Cancel</button></div>`,
    ),
  );
};

/* --- the handover panel on each pass --- */
const detailNow = window.detail;
window.detail = function (p) {
  let html = detailNow(p);
  if (p && !(U && U.email === p.byId)) html = html.replace(/<h3>Approval trail<\/h3><ul class="log">[\s\S]*?<\/ul>/, '');
  if (p && p.tk) setTimeout(syncConfirms, 500);
  if (!p || (p.status !== 'Released' && p.status !== 'Closed')) return html;
  const kind = p.status === 'Closed' && p.rt === 'For return' ? 'r' : 'o';
  const line = (label, c) =>
    `<p><b>${label}:</b> ${c ? esc(c.by + ', ' + c.at + (c.n ? ' – ' + c.n : '')) : 'not yet confirmed'}</p>`;
  const canSend = U && (U.role === 'Security' || U.role === 'Admin' || p.byId === U.email);
  return (
    html +
    `<div class="card np"><h2>Handover record</h2>${line('Receipt', p.rcv)}${p.rt === 'For return' ? line('Return', p.rcvRet) : ''}
    ${p.phOut ? '<h3>Release photos</h3>' + thumbs(p.phOut) : ''}${p.phIn ? '<h3>Return photos</h3>' + thumbs(p.phIn) : ''}
    ${canSend ? `<label>Receiver email<input id="rs_em" type="email" value="${esc(p.rce || '')}"></label><div class="row"><button class="btn" data-x="send" data-id="${esc(p.id)}" data-k="${kind}">Email confirmation link</button></div>` : ''}</div>`
  );
};

document.addEventListener('change', async (e) => {
  if (e.target.id !== 'shot' || !e.target.files[0]) return;
  if (shots.length >= 2) return toast('You can add up to 2 photos.');
  const d = await shrink(e.target.files[0]);
  e.target.value = '';
  if (!d) return toast('That photo could not be read.');
  shots.push(d);
  $('#shots').innerHTML = thumbs(shots);
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-x]');
  if (!b) return;
  const { x, id, k } = b.dataset,
    p = passById(id);
  if (!p) return;
  if (x === 'send') {
    p.rce = $('#rs_em').value.trim();
    return sendConfirm(p, k);
  }
  if (!shots.length && !(D.cfg && D.cfg.ph === false)) return toast('Take at least one photo.');
  const email = (($('#rl_em') || {}).value || '').trim();
  if (email && !MAIL_OK.test(email)) return toast('Check the receiver’s email.');
  if (x === 'release' && !p.rce && !email) return toast('Enter the receiver’s email first.');
  closeModal();
  if (!allowed(x, p)) return toast('This pass has already changed. Check its status.');
  if (email) p.rce = email;
  if (shots.length) p[x === 'release' ? 'phOut' : 'phIn'] = shots;
  S.view = id;
  actNow(x);
  if (p.rce) sendConfirm(p, x === 'release' ? 'o' : 'r');
});

/* ===== History tab, one per role ===== */
['Requester', 'Approver'].forEach((r) => TABS[r].push(['hist', 'History']));
TABS.Security.splice(TABS.Security.findIndex((x) => x[0] === 'all') + 1, 0, ['hist', 'History']);
IC.hist = IC.log;
/* History opens its list instead of hiding it in a collapsed group */
const listNow = window.list;
window.list = function (tab) {
  const html = listNow(tab);
  return tab === 'hist' ? html.replace(/<details class="gp g3"/g, '<details class="gp g3" open') : html;
};

/* ===== menu groups ===== */
(function () {
  const GROUPS = { home: 'Overview', new: 'Work', mine: 'Work', appr: 'Work', gate: 'Work', hist: 'Records', all: 'Records', recs: 'Records', log: 'Records', users: 'Admin', safe: 'Admin', set: 'Account', help: 'Account' };
  const renderBase = window.render;
  window.render = function () {
    renderBase();
    const nav = document.querySelector('#tabs');
    if (!nav || nav.querySelector('.sbl')) return;
    let last = '';
    [...nav.querySelectorAll('button[data-t]')].forEach((b) => {
      const g = GROUPS[b.dataset.t];
      if (g && g !== last) {
        b.insertAdjacentHTML('beforebegin', '<div class="sbl">' + g + '</div>');
        last = g;
      }
    });
  };
})();

/* ===== v3: duotone icons and the dark hero on Home ===== */
(function () {
  const W = (b) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
  const D = {
    home: '<path class="d" d="M5 10.5l7-6 7 6V20H5z"/><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    new: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    mine: '<path class="d" d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    appr: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    all: '<rect class="d" x="3" y="4" width="18" height="16" rx="3"/><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 9.5V20"/>',
    gate: '<path class="d" d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    recs: '<rect class="d" x="4" y="11" width="4" height="9" rx="1"/><rect class="d" x="10" y="4" width="4" height="16" rx="1"/><rect class="d" x="16" y="8" width="4" height="12" rx="1"/><path d="M4 20V11M10 20V4M16 20V8M2 20h20"/>',
    log: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle class="d" cx="9" cy="8" r="3.5"/><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .7 3.5 2.6 3.5 5.5"/>',
    safe: '<ellipse class="d" cx="12" cy="6" rx="8" ry="3"/><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    help: '<circle class="d" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>',
    set: '<circle class="d" cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  };
  Object.keys(D).forEach((k) => (IC[k] = W(D[k])));
  IC.hist = IC.log;
  const base = window.render;
  window.render = function () {
    base();
    const m = document.querySelector('#main');
    if (!m || m.querySelector('.hero')) return;
    const tiles = m.querySelector(':scope > .tiles');
    if (!tiles) return;
    const hero = document.createElement('section');
    hero.className = 'hero';
    m.insertBefore(hero, m.firstChild);
    [...m.children].forEach((c) => {
      if (c !== hero && (c === tiles || (c.compareDocumentPosition(tiles) & Node.DOCUMENT_POSITION_FOLLOWING && c.tagName !== 'SECTION'))) hero.appendChild(c);
    });
  };
})();
