import { upload } from "@vercel/blob/client";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let D = null;
let view = "overview";

async function api(path, opts = {}) {
  const r = await fetch("/api/" + path, { credentials: "same-origin", ...opts, headers: { "Content-Type": "application/json", ...(opts.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "auth/login") { showLogin(); throw new Error("Please sign in again."); }
  if (!r.ok) throw Object.assign(new Error(j.error || "Request failed"), { status: r.status });
  return j;
}
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }

const PCATS = [["brand-campaigns", "Brand campaigns"], ["ugc-videos", "UGC videos"], ["fashion-lifestyle", "Fashion & lifestyle"], ["beauty-wellness", "Beauty & wellness"], ["food-hospitality", "Food & hospitality"], ["product-photography", "Product photography"], ["travel", "Travel experiences"], ["cinematic-reels", "Cinematic reels"]];
const STAGES = ["Prospective", "Proposal sent", "Negotiating", "Approved", "In production", "Delivered", "Completed", "Declined"];
const collabRef = () => ({ k: "collaborationId", label: "Collaboration", type: "select", opts: [["", "—"], ...(D.collaborations || []).map((c) => [c.id, `${c.brand || "Untitled"} (${c.stage || ""})`])] });

const SCHEMA = {
  collaborations: {
    title: "Collaborations", sub: "Prospective collaborations, proposals, approved campaigns, deadlines and usage rights.", newLabel: "New collaboration",
    line: (x) => [x.brand || "Untitled", [x.stage, x.deadline && `Deadline ${x.deadline}`, x.contactName].filter(Boolean).join(" · ")],
    pills: (x) => [x.showcase && "On website"],
    fields: () => [
      { k: "brand", label: "Brand", req: true }, { k: "stage", label: "Stage", type: "select", opts: STAGES },
      { k: "contactName", label: "Contact person" }, { k: "contactEmail", label: "Contact email" }, { k: "contactPhone", label: "Contact number" },
      { k: "category", label: "Industry / category" },
      { k: "proposalSummary", label: "Campaign proposal", type: "textarea", full: true },
      { k: "proposalSentOn", label: "Proposal sent on", type: "date" }, { k: "proposalFile", label: "Proposal document", type: "file", scope: "private" },
      { k: "deliverablesSummary", label: "Agreed deliverables", type: "textarea", full: true },
      { k: "startDate", label: "Start date", type: "date" }, { k: "deadline", label: "Campaign deadline", type: "date" },
      { k: "usageRights", label: "Content usage rights", type: "select", opts: ["", "Organic only", "Paid ads", "Organic + paid", "Whitelisting / partnership ads", "Full buyout"] },
      { k: "usageExpiry", label: "Usage rights expire on", type: "date" }, { k: "exclusivity", label: "Exclusivity terms", full: true },
      { k: "fee", label: "Agreed fee (internal)" }, { k: "notes", label: "Internal notes", type: "textarea", full: true },
      { k: "showcase", label: "Confirmed & approved by the brand — show on website", type: "checkbox", full: true },
      { k: "logo", label: "Brand logo (website)", type: "file", scope: "public", accept: "image/*" },
      { k: "photos", label: "Selected photographs (website)", type: "files", scope: "public", accept: "image/*" },
      { k: "videoUrl", label: "Campaign video link (Instagram / YouTube / Vimeo)" },
      { k: "highlights", label: "Campaign highlights (website)", type: "textarea", full: true },
      { k: "verifiedStats", label: "Verified performance statistics (website)", type: "textarea", full: true },
    ],
  },
  deliverables: {
    title: "Video deliverables", sub: "Track each video or asset and its content approval status.", newLabel: "New deliverable",
    line: (x) => [x.title || "Untitled", [brandOf(x.collaborationId), x.type, x.dueDate && `Due ${x.dueDate}`].filter(Boolean).join(" · ")],
    pills: (x) => [x.status],
    fields: () => [
      { k: "title", label: "Deliverable", req: true }, collabRef(),
      { k: "type", label: "Format", type: "select", opts: ["", "Reel", "UGC video", "Story", "Static post", "Photo set", "Long-form video", "Voice-over", "Other"] },
      { k: "status", label: "Approval status", type: "select", opts: ["Planned", "Scripting", "Shooting", "Editing", "Sent for review", "Changes requested", "Approved", "Delivered", "Published"] },
      { k: "dueDate", label: "Due date", type: "date" }, { k: "publishDate", label: "Publish date", type: "date" },
      { k: "link", label: "Draft / delivery link", full: true }, { k: "feedback", label: "Brand feedback", type: "textarea", full: true },
    ],
  },
  calendar: {
    title: "Content calendar", sub: "Plan shoots, posts and campaign milestones.", newLabel: "New calendar entry",
    line: (x) => [`${x.date || "No date"} — ${x.title || ""}`, [brandOf(x.collaborationId), x.platform].filter(Boolean).join(" · ")],
    pills: (x) => [x.status],
    fields: () => [
      { k: "date", label: "Date", type: "date", req: true }, { k: "title", label: "What", req: true }, collabRef(),
      { k: "platform", label: "Platform", type: "select", opts: ["", "Instagram", "Instagram Reels", "Instagram Stories", "YouTube", "Brand channel", "Website", "Shoot", "Event", "Other"] },
      { k: "status", label: "Status", type: "select", opts: ["Planned", "Confirmed", "Done", "Postponed"] }, { k: "notes", label: "Notes", type: "textarea", full: true },
    ],
  },
  payments: {
    title: "Payments & invoices", sub: "Invoices, amounts and payment status for each collaboration.", newLabel: "New invoice",
    line: (x) => [`${x.invoiceNo || "Invoice"} — ${brandOf(x.collaborationId) || ""}`, [x.amount ? `₹${Number(x.amount).toLocaleString("en-IN")}` : "", x.dueOn && `Due ${x.dueOn}`].filter(Boolean).join(" · ")],
    pills: (x) => [x.status],
    fields: () => [
      { k: "invoiceNo", label: "Invoice number", req: true }, collabRef(), { k: "amount", label: "Amount (₹)", type: "number" },
      { k: "status", label: "Status", type: "select", opts: ["Draft", "Sent", "Part-paid", "Paid", "Overdue", "Cancelled"] },
      { k: "issuedOn", label: "Issued on", type: "date" }, { k: "dueOn", label: "Due on", type: "date" }, { k: "paidOn", label: "Paid on", type: "date" },
      { k: "invoiceFile", label: "Invoice file", type: "file", scope: "private" }, { k: "notes", label: "Notes", type: "textarea", full: true },
    ],
  },
  testimonials: {
    title: "Brand testimonials", sub: "Only testimonials marked approved appear on the website.", newLabel: "New testimonial",
    line: (x) => [`“${String(x.quote || "").slice(0, 90)}”`, [x.author, x.brand].filter(Boolean).join(" · ")],
    pills: (x) => [x.approved ? "Published" : "Not published"],
    fields: () => [
      { k: "quote", label: "Testimonial", type: "textarea", full: true, req: true }, { k: "author", label: "Name", req: true }, { k: "role", label: "Role" }, { k: "brand", label: "Brand" },
      { k: "approved", label: "Confirmed and approved by the brand — publish", type: "checkbox", full: true },
    ],
  },
  portfolio: {
    title: "Portfolio", sub: "Upload photos and videos, or link Instagram Reels. Published items appear on the Portfolio page.", newLabel: "New portfolio item",
    line: (x) => [x.title || x.brand || "Untitled", [catLabel(x.category), x.brand].filter(Boolean).join(" · ")],
    pills: (x) => [x.published ? "Published" : "Draft", x.featured && "Featured"],
    fields: () => [
      { k: "title", label: "Title", req: true }, { k: "brand", label: "Brand name" },
      { k: "category", label: "Category", type: "select", opts: PCATS, req: true },
      { k: "objective", label: "Campaign objective", type: "textarea", full: true },
      { k: "description", label: "Description", type: "textarea", full: true },
      { k: "results", label: "Campaign results (verified only)", type: "textarea", full: true },
      { k: "media", label: "Photos & videos", type: "files", scope: "public", accept: "image/*,video/*" },
      { k: "reelUrl", label: "Instagram Reel / post link", full: true }, { k: "videoUrl", label: "YouTube / Vimeo link", full: true },
      { k: "featured", label: "Feature on homepage", type: "checkbox" }, { k: "published", label: "Published", type: "checkbox" },
    ],
  },
};
const brandOf = (id) => (D.collaborations.find((c) => c.id === id) || {}).brand || "";
const catLabel = (k) => (PCATS.find((c) => c[0] === k) || [k, k])[1];

const NAV = [["overview", "Overview"], ["enquiries", "Brand enquiries"], ["collaborations", "Collaborations"], ["deliverables", "Video deliverables"], ["calendar", "Content calendar"], ["payments", "Payments & invoices"], ["testimonials", "Testimonials"], ["portfolio", "Portfolio"], ["mediakit", "Media kit"], ["settings", "Settings"]];

function showLogin() { $("#app").hidden = true; $("#login").hidden = false; $("#pin").focus(); }
async function boot() {
  try { const sess = await api("auth/session"); if (!sess || !sess.ok) throw new Error("no session"); try { await refresh(); } catch (e) { if (e.status >= 500 || !e.status) { $("#login").hidden = true; $("#app").hidden = false; $("#app").innerHTML = '<p role="alert" style="padding:1rem;border:1px solid currentColor;border-radius:10px;margin:1rem">Storage is temporarily unavailable. Your data is safe; please try again later.</p>'; return; } throw e; } $("#login").hidden = true; $("#app").hidden = false; render(); } catch { showLogin(); }
}
$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault(); $("#loginMsg").textContent = "";
  try { await api("auth/login", { method: "POST", body: JSON.stringify({ pin: $("#pin").value }) }); $("#pin").value = ""; await boot(); }
  catch (err) { $("#loginMsg").textContent = err.status >= 500 ? "Storage is temporarily unavailable. Your data is safe; please try again later." : err.message; }
});
$("#logout").addEventListener("click", async () => { await api("auth/logout", { method: "POST" }).catch(() => {}); location.reload(); });
$("#menuBtn").addEventListener("click", () => { const s = $("#side"); s.classList.toggle("open"); $("#menuBtn").setAttribute("aria-expanded", String(s.classList.contains("open"))); });

async function refresh() { D = await api("admin/data"); }

function render() {
  const newEnq = D.enquiries.filter((x) => x.status === "new").length;
  $("#side").innerHTML = NAV.map(([k, l]) => `<button type="button" data-v="${k}" aria-current="${k === view}">${l}${k === "enquiries" && newEnq ? `<span class="badge">${newEnq}</span>` : ""}</button>`).join("");
  $$("#side button").forEach((b) => b.addEventListener("click", () => { view = b.dataset.v; $("#side").classList.remove("open"); render(); window.scrollTo(0, 0); }));
  const m = $("#main");
  if (view === "overview") m.innerHTML = overview();
  else if (view === "enquiries") m.innerHTML = enquiries();
  else if (view === "mediakit") m.innerHTML = mediakit();
  else if (view === "settings") m.innerHTML = settings();
  else m.innerHTML = listView(view);
  bind(m);
}

function overview() {
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const deadlines = [
    ...D.collaborations.filter((c) => c.deadline && c.deadline >= today && c.deadline <= soon && !["Completed", "Declined"].includes(c.stage)).map((c) => [c.deadline, `Campaign deadline — ${c.brand}`]),
    ...D.deliverables.filter((x) => x.dueDate && x.dueDate >= today && x.dueDate <= soon && !["Delivered", "Published"].includes(x.status)).map((x) => [x.dueDate, `${x.title} — ${brandOf(x.collaborationId)}`]),
    ...D.calendar.filter((x) => x.date && x.date >= today && x.date <= soon).map((x) => [x.date, `${x.title}${x.platform ? ` (${x.platform})` : ""}`]),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  const unpaid = D.payments.filter((p) => ["Sent", "Part-paid", "Overdue"].includes(p.status));
  const t = (n, l) => `<div class="tile"><b>${n}</b><span>${l}</span></div>`;
  return `<h1>Overview</h1><p class="sub">Everything happening across enquiries, campaigns and the website.</p>
  <div class="tiles">${t(D.enquiries.filter((x) => x.status === "new").length, "New enquiries")}${t(D.collaborations.filter((c) => ["Prospective", "Proposal sent", "Negotiating"].includes(c.stage)).length, "Prospective / proposals")}${t(D.collaborations.filter((c) => ["Approved", "In production"].includes(c.stage)).length, "Active collaborations")}${t(D.deliverables.filter((x) => ["Sent for review", "Changes requested"].includes(x.status)).length, "Awaiting approval")}${t(unpaid.length, "Unpaid invoices")}${t(D.portfolio.filter((p) => p.published).length, "Published portfolio")}</div>
  <h2 style="font:400 22px Playfair,serif">Next 14 days</h2>${deadlines.length ? `<div class="list">${deadlines.map(([d, l]) => `<div class="row"><div><h3>${esc(l)}</h3><p>${esc(d)}</p></div></div>`).join("")}</div>` : `<div class="emptyA">No deadlines or calendar entries in the next 14 days.</div>`}
  <h2 style="font:400 22px Playfair,serif;margin-top:26px">Website checklist</h2><div class="list">${[["WhatsApp number", D.settings.whatsapp], ["Business email", D.settings.email], ["Hero photo or video", D.settings.heroImage || D.settings.heroVideo], ["Media kit PDF", D.settings.mediaKitFile], ["Published portfolio items", D.portfolio.some((p) => p.published)]].map(([l, ok]) => `<div class="row"><div><h3>${ok ? "✓" : "○"} ${l}</h3><p>${ok ? "Set" : "Not set yet"}</p></div></div>`).join("")}</div>`;
}

let enqFilter = "all";
const KIND = { collab: "Brand collaboration", ugc: "UGC", mediakit: "Media kit request", contact: "Contact" };
function enquiries() {
  const list = D.enquiries.filter((x) => enqFilter === "all" || x.kind === enqFilter);
  return `<h1>Brand enquiries</h1><p class="sub">Every website form lands here. Uploaded briefs are private and download only from this dashboard.</p>
  <div class="bar"><select id="enqFilter" aria-label="Filter enquiries"><option value="all">All enquiries</option>${Object.entries(KIND).map(([k, l]) => `<option value="${k}"${enqFilter === k ? " selected" : ""}>${l}</option>`).join("")}</select><button class="btn btn--ghost btn--sm" data-act="csv">Export CSV (Notion / Sheets)</button></div>
  ${list.length ? `<div class="list">${list.map((x) => `<div class="row"><div><h3>${esc(x.fields.brand || x.fields.contactPerson || x.fields.name || "Enquiry")} <span class="pill">${KIND[x.kind] || x.kind}</span><span class="pill pill--gold">${esc(x.status)}</span></h3><p>${esc([x.fields.contactPerson || x.fields.name, x.fields.email, x.fields.phone].filter(Boolean).join(" · "))} — ${new Date(x.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST · ${esc(x.id)}${x.attachments && x.attachments.length ? " · 📎" : ""}</p></div><div class="acts"><button class="btn btn--sm" data-act="enq" data-id="${x.id}">Open</button></div></div>`).join("")}</div>` : `<div class="emptyA">No enquiries yet.</div>`}`;
}

function enquiryDrawer(x) {
  const rows = Object.entries(x.fields).map(([k, v]) => `<div><dt>${esc(k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()))}</dt><dd>${esc(Array.isArray(v) ? v.join(", ") : v)}</dd></div>`).join("");
  const att = (x.attachments || []).map((a) => `<a class="btn btn--ghost btn--sm" href="/api/admin/file?id=${encodeURIComponent(a.id)}">Download ${esc(a.name)}</a>`).join(" ");
  openDrawer(`${KIND[x.kind] || "Enquiry"} · ${x.id}`, `<dl class="kv">${rows}</dl>${att ? `<p>${att}</p>` : ""}
  <div class="fgrid"><div class="fld"><label for="enqStatus">Status</label><select id="enqStatus">${["new", "contacted", "proposal sent", "converted", "closed"].map((s) => `<option${s === x.status ? " selected" : ""}>${s}</option>`).join("")}</select></div>
  <div class="fld full"><label for="enqNotes">Internal notes</label><textarea id="enqNotes">${esc(x.notes || "")}</textarea></div></div>
  <div class="bar" style="margin-top:16px"><button class="btn" id="enqSave">Save</button>${x.kind !== "mediakit" ? `<button class="btn btn--ghost" id="enqConvert">Convert to collaboration</button>` : ""}<button class="btn btn--danger" id="enqDel">Delete</button></div>`);
  $("#enqSave").onclick = async () => { await api(`admin/enquiries/${x.id}`, { method: "PUT", body: JSON.stringify({ status: $("#enqStatus").value, notes: $("#enqNotes").value }) }); await done("Saved"); };
  const cv = $("#enqConvert");
  if (cv) cv.onclick = async () => {
    const f = x.fields;
    await api("admin/collaborations", { method: "POST", body: JSON.stringify({ brand: f.brand || f.contactPerson || f.name, stage: "Prospective", contactName: f.contactPerson || f.name || "", contactEmail: f.email || "", contactPhone: f.phone || "", category: f.industry || "", deliverablesSummary: [f.collabType, f.videosRequired && `${f.videosRequired} videos`, f.product].filter(Boolean).join("\n"), usageRights: "", exclusivity: f.exclusivity || "", deadline: f.deliveryDate || "", notes: `From enquiry ${x.id}` }) });
    await api(`admin/enquiries/${x.id}`, { method: "PUT", body: JSON.stringify({ status: "converted" }) });
    await done("Collaboration created");
  };
  $("#enqDel").onclick = async () => { if (!confirm("Delete this enquiry and its uploaded files?")) return; await api(`admin/enquiries/${x.id}`, { method: "DELETE" }); await done("Deleted"); };
}

function listView(col) {
  const s = SCHEMA[col];
  let list = D[col] || [];
  if (col === "calendar") list = [...list].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return `<h1>${s.title}</h1><p class="sub">${s.sub}</p><div class="bar"><button class="btn" data-act="new" data-col="${col}">${s.newLabel}</button></div>
  ${list.length ? `<div class="list">${list.map((x) => { const [h, p] = s.line(x); return `<div class="row"><div><h3>${esc(h)} ${(s.pills(x) || []).filter(Boolean).map((t) => `<span class="pill pill--gold">${esc(t)}</span>`).join("")}</h3><p>${esc(p)}</p></div><div class="acts"><button class="btn btn--sm" data-act="edit" data-col="${col}" data-id="${x.id}">Edit</button></div></div>`; }).join("")}</div>` : `<div class="emptyA">Nothing here yet.</div>`}`;
}

// ---------- generic form ----------
const fileById = (id) => D.files.find((f) => f.id === id);
function thumb(id, name) {
  const f = fileById(id);
  if (!f) return "";
  const inner = f.scope === "public" && /^image\//.test(f.type) ? `<img src="/api/media?id=${id}" alt="">` : f.scope === "public" && /^video\//.test(f.type) ? `<video src="/api/media?id=${id}#t=0.1" muted preload="metadata"></video>` : `<a href="/api/admin/file?id=${id}">${esc(f.name).slice(0, 40)}</a>`;
  return `<div class="thumb" data-file="${id}">${inner}<button type="button" data-rm="${name}" data-fid="${id}" aria-label="Remove">×</button></div>`;
}
function fieldHtml(fd, v) {
  const id = `fld-${fd.k}`;
  const full = fd.full || fd.type === "textarea" || fd.type === "files" ? " full" : "";
  if (fd.type === "checkbox") return `<label class="chk${full}"><input type="checkbox" name="${fd.k}"${v ? " checked" : ""}> ${esc(fd.label)}</label>`;
  let c;
  if (fd.type === "select") c = `<select id="${id}" name="${fd.k}"${fd.req ? " required" : ""}>${fd.opts.map((o) => { const [val, l] = Array.isArray(o) ? o : [o, o || "—"]; return `<option value="${esc(val)}"${String(v ?? "") === String(val) ? " selected" : ""}>${esc(l)}</option>`; }).join("")}</select>`;
  else if (fd.type === "textarea") c = `<textarea id="${id}" name="${fd.k}"${fd.req ? " required" : ""}>${esc(v || "")}</textarea>`;
  else if (fd.type === "file" || fd.type === "files") {
    const ids = fd.type === "files" ? (Array.isArray(v) ? v : []) : v ? [v] : [];
    c = `<div class="thumbs" data-thumbs="${fd.k}">${ids.map((i) => thumb(i, fd.k)).join("")}</div><input type="hidden" name="${fd.k}" value="${esc(JSON.stringify(ids))}" data-ftype="${fd.type}"><input id="${id}" type="file" data-up="${fd.k}" data-scope="${fd.scope}" data-multi="${fd.type === "files"}"${fd.accept ? ` accept="${fd.accept}"` : ""}${fd.type === "files" ? " multiple" : ""}><span class="note" data-upnote="${fd.k}"></span>`;
  } else c = `<input id="${id}" name="${fd.k}" type="${fd.type || "text"}" value="${esc(v ?? "")}"${fd.req ? " required" : ""}>`;
  return `<div class="fld${full}"><label for="${id}">${esc(fd.label)}${fd.req ? " *" : ""}</label>${c}</div>`;
}

async function uploadFile(file, scope) {
  const safe = file.name.replace(/[^\w.\-]+/g, "-").slice(-80) || "file";
  const b = await upload(`sd/${scope === "public" ? "media" : "private"}/${safe}`, file, { access: "private", handleUploadUrl: "/api/admin/upload", contentType: file.type || undefined, multipart: file.size > 8 * 1024 * 1024 });
  const r = await api("admin/file", { method: "POST", body: JSON.stringify({ pathname: b.pathname, name: file.name, type: file.type, scope }) });
  D.files.unshift(r.file);
  return r.file.id;
}

function bindFileInputs(root, removed) {
  $$("input[data-up]", root).forEach((inp) => inp.addEventListener("change", async () => {
    const k = inp.dataset.up, hidden = $(`input[name="${k}"]`, root), note = $(`[data-upnote="${k}"]`, root);
    let ids = JSON.parse(hidden.value || "[]");
    const files = Array.from(inp.files);
    inp.disabled = true;
    try {
      for (const [i, file] of files.entries()) {
        note.textContent = `Uploading ${i + 1}/${files.length}: ${file.name}…`;
        const id = await uploadFile(file, inp.dataset.scope);
        if (inp.dataset.multi === "true") ids.push(id); else { ids.forEach((x) => removed.add(x)); ids = [id]; }
      }
      note.textContent = "Uploaded. Remember to save.";
    } catch (e) { note.textContent = "Upload failed: " + e.message; }
    inp.disabled = false; inp.value = "";
    hidden.value = JSON.stringify(ids);
    $(`[data-thumbs="${k}"]`, root).innerHTML = ids.map((i) => thumb(i, k)).join("");
  }));
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm]");
    if (!b) return;
    const k = b.dataset.rm, hidden = $(`input[name="${k}"]`, root);
    hidden.value = JSON.stringify(JSON.parse(hidden.value || "[]").filter((x) => x !== b.dataset.fid));
    removed.add(b.dataset.fid); b.parentElement.remove();
  });
}

function readForm(root, fields) {
  const o = {};
  for (const fd of fields) {
    const el = $(`[name="${fd.k}"]`, root);
    if (!el) continue;
    if (fd.type === "checkbox") o[fd.k] = el.checked;
    else if (fd.type === "files") o[fd.k] = JSON.parse(el.value || "[]");
    else if (fd.type === "file") o[fd.k] = JSON.parse(el.value || "[]")[0] || "";
    else o[fd.k] = el.value;
  }
  return o;
}

function editDrawer(col, item) {
  const s = SCHEMA[col], fields = s.fields(), removed = new Set();
  openDrawer(item ? `Edit · ${s.title}` : s.newLabel, `<form id="edForm" class="fgrid">${fields.map((fd) => fieldHtml(fd, item ? item[fd.k] : fd.type === "select" && fd.k === "status" ? fd.opts[0] : "")).join("")}
  <div class="bar full" style="margin-top:8px"><button class="btn" type="submit">Save</button>${item ? `<button class="btn btn--danger" type="button" id="edDel">Delete</button>` : ""}</div><p class="msg full" id="edMsg"></p></form>`);
  const form = $("#edForm");
  bindFileInputs(form, removed);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = readForm(form, fields);
    const miss = fields.find((fd) => fd.req && !String(data[fd.k] || "").trim());
    if (miss) { $("#edMsg").textContent = `${miss.label} is required.`; return; }
    try {
      if (item) await api(`admin/${col}/${item.id}`, { method: "PUT", body: JSON.stringify(data) });
      else await api(`admin/${col}`, { method: "POST", body: JSON.stringify(data) });
      for (const id of removed) await api(`admin/file?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
      await done("Saved");
    } catch (err) { $("#edMsg").textContent = err.message; }
  });
  const del = $("#edDel");
  if (del) del.onclick = async () => { if (!confirm("Delete this item and its uploaded files?")) return; await api(`admin/${col}/${item.id}`, { method: "DELETE" }); await done("Deleted"); };
}

// ---------- settings & media kit ----------
const SETTINGS_FIELDS = [
  { k: "whatsapp", label: "WhatsApp number (with country code, e.g. 9198xxxxxxxx)" }, { k: "email", label: "Business email", type: "email" },
  { k: "instagram", label: "Instagram URL" }, { k: "facebook", label: "Facebook URL" }, { k: "youtube", label: "YouTube URL" }, { k: "linkedin", label: "LinkedIn URL" },
  { k: "threads", label: "Threads URL" }, { k: "x", label: "X (Twitter) URL" }, { k: "pinterest", label: "Pinterest URL" },
  { k: "ga4Id", label: "Google Analytics 4 Measurement ID (G-XXXX)" },
  { k: "heroImage", label: "Homepage hero photograph", type: "file", scope: "public", accept: "image/*" },
  { k: "heroVideo", label: "Homepage cinematic intro video (MP4, optional)", type: "file", scope: "public", accept: "video/mp4,video/webm,video/quicktime" },
  { k: "portrait", label: "About page portrait", type: "file", scope: "public", accept: "image/*" },
  { k: "aboutBio", label: "About Shilpa — biography (blank lines separate paragraphs)", type: "textarea", full: true },
];
const MK_FIELDS = [
  { k: "mediaKitFile", label: "Media kit PDF", type: "file", scope: "private", accept: "application/pdf,.pdf" },
  { k: "mediaKitInstant", label: "Allow instant download after the request form", type: "checkbox", full: true },
  { k: "mediaKitIntro", label: "Creator introduction (media kit page)", type: "textarea", full: true },
  { k: "photos", label: "Professional photographs (media kit page)", type: "files", scope: "public", accept: "image/*" },
  { k: "followers", label: "Instagram follower count" }, { k: "avgReach", label: "Average reach" }, { k: "engagement", label: "Engagement rate" },
  { k: "statsAsOf", label: "Figures as of (date)", type: "date" },
  { k: "demographics", label: "Audience demographics", type: "textarea", full: true },
  { k: "statsVerified", label: "These figures are verified — show them on the website", type: "checkbox", full: true },
];
function settingsForm(title, sub, fields, id) {
  const s = { mediaKitInstant: true, instagram: "https://www.instagram.com/shilpa_dasari/", ...D.settings };
  return `<h1>${title}</h1><p class="sub">${sub}</p><form id="${id}" class="fgrid">${fields.map((fd) => fieldHtml(fd, s[fd.k])).join("")}<div class="bar full"><button class="btn" type="submit">Save</button></div><p class="msg full" id="${id}Msg"></p></form>`;
}
function settings() { return settingsForm("Settings", "Contact details, social links, analytics and key website imagery. Contact number, email and socials are pending from the client — the WhatsApp button and links appear once set.", SETTINGS_FIELDS, "setForm"); }
function mediakit() {
  const reqs = D.enquiries.filter((x) => x.kind === "mediakit");
  return settingsForm("Media kit", "Upload the media kit PDF and verified figures. Requests from the website are listed below.", MK_FIELDS, "mkForm") +
    `<h2 style="font:400 22px Playfair,serif;margin-top:30px">Media kit requests (${reqs.length})</h2>${reqs.length ? `<div class="list">${reqs.map((x) => `<div class="row"><div><h3>${esc(x.fields.brand || x.fields.name)}</h3><p>${esc([x.fields.name, x.fields.email, x.fields.phone].filter(Boolean).join(" · "))} · ${new Date(x.createdAt).toLocaleDateString("en-IN")}</p></div><div class="acts"><button class="btn btn--sm" data-act="enq" data-id="${x.id}">Open</button></div></div>`).join("")}</div>` : `<div class="emptyA">No requests yet.</div>`}`;
}

function bind(m) {
  m.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
    const a = b.dataset.act;
    if (a === "new") editDrawer(b.dataset.col, null);
    if (a === "edit") editDrawer(b.dataset.col, D[b.dataset.col].find((x) => x.id === b.dataset.id));
    if (a === "enq") enquiryDrawer(D.enquiries.find((x) => x.id === b.dataset.id));
    if (a === "csv") exportCsv();
  }));
  const ef = $("#enqFilter", m);
  if (ef) ef.addEventListener("change", () => { enqFilter = ef.value; render(); });
  for (const [id, fields] of [["setForm", SETTINGS_FIELDS], ["mkForm", MK_FIELDS]]) {
    const form = $("#" + id, m);
    if (!form) continue;
    const removed = new Set();
    bindFileInputs(form, removed);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("admin/settings", { method: "PUT", body: JSON.stringify(readForm(form, fields)) });
        for (const fid of removed) await api(`admin/file?id=${encodeURIComponent(fid)}`, { method: "DELETE" }).catch(() => {});
        await done("Saved");
      } catch (err) { $("#" + id + "Msg").textContent = err.message; }
    });
  }
}

function exportCsv() {
  const keys = new Set();
  D.enquiries.forEach((x) => Object.keys(x.fields).forEach((k) => keys.add(k)));
  const cols = ["id", "kind", "status", "createdAt", ...keys, "notes"];
  const cell = (v) => `"${String(Array.isArray(v) ? v.join("; ") : v ?? "").replace(/"/g, '""')}"`;
  const rows = [cols.join(","), ...D.enquiries.map((x) => cols.map((c) => cell(c in x ? x[c] : x.fields[c])).join(","))];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
  a.download = `shilpa-enquiries-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
}

function openDrawer(title, html) { $("#drawerTitle").textContent = title; $("#drawerBody").innerHTML = html; $("#drawer").hidden = false; document.body.style.overflow = "hidden"; $("#drawerX").focus(); }
function closeDrawer() { $("#drawer").hidden = true; document.body.style.overflow = ""; }
$("#drawerX").addEventListener("click", closeDrawer);
$("#drawer").addEventListener("click", (e) => { if (e.target.id === "drawer") closeDrawer(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
async function done(msg) { closeDrawer(); await refresh(); render(); toast(msg); }

boot();
