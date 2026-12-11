(() => {
  const app = document.querySelector("#app");
  const dialog = document.querySelector("#app-dialog");
  const toastRegion = document.querySelector("#toast-region");
  const data = window.DemoData;
  const views = [
    ["home", "總覽", "▦"], ["tasks", "任務清單", "✓"], ["meetings", "討論安排", "▣"],
    ["notifications", "通知中心", "♧"], ["team", "團隊設定", "⚙"], ["settings", "通知偏好", "☷"]
  ];
  const esc = (value = "") => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const userName = uid => data.state.users.find(u => u.uid === uid)?.name || (uid === data.state.currentUid ? data.currentUser?.name : "尚未指派") || "尚未指派";
  const currentTeam = () => data.currentTeam;
  const teamTasks = () => data.state.tasks.filter(t => t.teamId === currentTeam()?.id);
  const teamMeetings = () => data.state.meetings.filter(m => m.teamId === currentTeam()?.id);
  const unread = () => data.state.notifications.filter(n => n.teamId === currentTeam()?.id && !n.read).length;
  const isLeader = () => data.currentUser?.role === "leader";
  const myResponse = meeting => meeting.responses?.[data.state.currentUid] || { receiptStatus: "pending", attendanceStatus: "pending" };
  const fmt = (value, options = { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) => value ? new Intl.DateTimeFormat("zh-TW", options).format(new Date(value)) : "未設定";
  const dayDiff = value => Math.ceil((new Date(value).setHours(0,0,0,0) - new Date().setHours(0,0,0,0)) / 86400000);
  const toast = message => { const node = document.createElement("div"); node.className = "toast"; node.textContent = message; toastRegion.append(node); setTimeout(() => node.remove(), 3000); };
  const person = uid => `<span class="avatar avatar-${esc((uid || "x").slice(-1))}">${esc(data.state.users.find(u => u.uid === uid)?.initials || "?")}</span>`;
  const statusLabel = (task) => {
    if (task.status === "done") return `<span class="pill pill-green">已完成</span>`;
    if (new Date(task.dueAt) < new Date()) return `<span class="pill pill-red">已逾期</span>`;
    if (task.status === "in_progress") return `<span class="pill pill-blue">進行中</span>`;
    return `<span class="pill pill-amber">待處理</span>`;
  };
  const dueLabel = task => {
    const n = dayDiff(task.dueAt);
    return n < 0 && task.status !== "done" ? `逾期 ${Math.abs(n)} 天` : n === 0 ? "今天到期" : n === 1 ? "明天到期" : fmt(task.dueAt, { month: "numeric", day: "numeric" });
  };
  const setView = async view => { await data.setView(view); render(); window.scrollTo({ top: 0, behavior: "smooth" }); };

  function shell(content) {
    const u = data.currentUser;
    const team = currentTeam();
    const nav = views.map(([id, label, icon]) => `<button class="nav-link ${data.state.activeView === id ? "active" : ""}" data-view="${id}"><span class="nav-icon">${icon}</span><span>${label}</span>${id === "notifications" && unread() ? `<b class="nav-badge">${unread()}</b>` : ""}</button>`).join("");
    return `<aside class="sidebar">
      <a class="brand" href="#" data-view="home"><span class="brand-icon">一</span><span><b>一起交差</b><small>TEAM WORKSPACE</small></span></a>
      <label class="field-label" for="team-select">目前團隊</label>
      <select class="team-select" id="team-select">${data.state.teams.map(t => `<option value="${t.id}" ${t.id === team?.id ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select>
      <div class="nav-caption">工作空間</div><nav class="main-nav">${nav}</nav>
      <div class="sidebar-bottom"><div class="member-line">${person(u.uid)}<span><b>${esc(u.name)}</b><small>${esc(u.email || "Google 帳戶")} · ${isLeader() ? "組長" : "組員"}</small></span></div>
      <button class="logout-link" data-action="logout">登出 <span>↗</span></button></div>
    </aside><main class="main-area"><header class="topbar"><div class="mobile-brand"><span class="brand-icon">一</span><b>一起交差</b></div><div class="breadcrumb">${esc(team?.name || "我的空間")} <span>/</span> ${views.find(v => v[0] === data.state.activeView)?.[1] || "總覽"}</div><div class="top-actions"><span class="prototype-chip"><i></i> Firestore 同步</span><button class="icon-button notification-button" data-view="notifications" aria-label="通知中心">♧${unread() ? `<i></i>` : ""}</button><span class="top-avatar">${esc(u.initials)}</span></div></header>
      <section class="page-content">${data.state.error ? `<div class="alert-strip firebase-error"><span>!</span><div><b>Firebase 連線問題</b><small>${esc(data.state.error)}</small></div></div>` : ""}${content}</section><footer class="app-footer">一起交差 <span>·</span> 讓每個進度都有人接住 <span class="demo-note">團隊與任務同步至 Firestore；討論及通知仍為此瀏覽器資料</span></footer></main>
      <nav class="mobile-nav">${views.slice(0, 4).map(([id, label, icon]) => `<button data-view="${id}" class="${data.state.activeView === id ? "active" : ""}"><span>${icon}</span>${label}</button>`).join("")}</nav>`;
  }

  function pageHeading(eyebrow, title, desc, action = "") { return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${desc}</p></div>${action ? `<div class="heading-actions">${action}</div>` : ""}</div>`; }
  function taskRow(t, compact = false) {
    const canComplete = t.assigneeUid === data.state.currentUid || isLeader();
    return `<article class="task-row ${compact ? "compact" : ""}"><button class="task-check ${t.status === "done" ? "checked" : ""}" data-action="toggle-task" data-id="${t.id}" ${canComplete ? "" : "disabled"} aria-label="切換任務完成狀態">${t.status === "done" ? "✓" : ""}</button><div class="task-main"><button class="task-title" data-action="edit-task" data-id="${t.id}">${esc(t.title)}</button><div class="task-meta">${person(t.assigneeUid)} <span>${esc(userName(t.assigneeUid))}</span><span class="meta-dot">·</span><span>${compact ? "期限" : "負責人"} ${compact ? dueLabel(t) : ""}</span></div></div><div class="task-end">${statusLabel(t)}<span class="task-date">${fmt(t.dueAt, { month: "numeric", day: "numeric" })}</span></div></article>`;
  }
  function homePage() {
    const tasks = teamTasks().filter(t => t.status !== "done").sort((a,b) => new Date(a.dueAt) - new Date(b.dueAt));
    const overdue = tasks.filter(t => new Date(t.dueAt) < new Date());
    const upcoming = tasks.filter(t => new Date(t.dueAt) >= new Date());
    const meetings = teamMeetings().filter(m => m.status === "published").sort((a,b) => new Date(a.startsAt) - new Date(b.startsAt));
    const soon = meetings[0];
    const pending = meetings.reduce((total, meeting) => total + (isLeader()
      ? Object.values(meeting.responses || {}).filter(r => r.receiptStatus === "pending" || r.attendanceStatus === "pending").length
      : (myResponse(meeting).receiptStatus === "pending" || myResponse(meeting).attendanceStatus === "pending" ? 1 : 0)), 0);
    const actions = `<button class="button button-soft" data-view="meetings">＋ 提出討論</button><button class="button button-primary" data-action="new-task">＋ 新增任務</button>`;
    return `${pageHeading("TEAM OVERVIEW", `早安，${esc(data.currentUser.name)} <span class="wave">☀</span>`, "把任務和討論放在一起，今天的進度一目了然。", actions)}
      <div class="metric-grid"><article class="metric-card"><div class="metric-head"><span>進行中任務</span><span class="metric-icon violet">↗</span></div><strong>${tasks.length}</strong><small>尚未完成的組內任務</small><div class="metric-foot"><span class="metric-bar"><i style="width:${Math.max(10, Math.round((teamTasks().filter(t=>t.status === "done").length / Math.max(teamTasks().length,1))*100))}%"></i></span><span>${teamTasks().filter(t=>t.status === "done").length}/${teamTasks().length} 完成</span></div></article>
      <article class="metric-card"><div class="metric-head"><span>快到期</span><span class="metric-icon amber">◷</span></div><strong>${upcoming.filter(t => dayDiff(t.dueAt) <= 3).length}<small class="metric-unit">項</small></strong><small>未來三天內需要留意</small><div class="metric-foot text-amber">${upcoming[0] ? `最近期限 ${dueLabel(upcoming[0])}` : "目前沒有即將到期任務"}</div></article>
      <article class="metric-card"><div class="metric-head"><span>${isLeader() ? "待回覆成員" : "待確認討論"}</span><span class="metric-icon teal">▣</span></div><strong>${pending}<small class="metric-unit">${isLeader() ? "項待回覆" : "場待回覆"}</small></strong><small>${soon ? `最近一場 ${fmt(soon.startsAt)}` : "安排一次小組討論"}</small><div class="metric-foot text-teal">${soon ? esc(soon.title) : "尚無已發布討論"}</div></article></div>
      <div class="home-grid"><div class="stack"><section class="card"><div class="card-heading"><div><h2>需要留意的任務</h2><p>期限將近與尚未完成的工作</p></div><button class="text-button" data-view="tasks">查看全部 →</button></div>
      ${overdue.length ? `<div class="alert-strip"><span>!</span><div><b>${overdue.length} 項任務已逾期</b><small>建議確認負責人與新的完成時間</small></div></div>` : ""}
      <div class="task-list">${[...overdue, ...upcoming].slice(0,4).map(t=>taskRow(t,true)).join("") || `<div class="empty-state">目前沒有待處理任務，做得好！</div>`}</div></section>
      <section class="card"><div class="card-heading"><div><h2>近期討論</h2><p>掌握每位組員的通知與出席回覆</p></div><button class="text-button" data-view="meetings">討論管理 →</button></div>${soon ? meetingSummary(soon) : `<div class="empty-state">目前沒有已發布的討論安排。</div>`}</section>
      <section class="ai-banner"><div class="ai-glyph">✦</div><div><b>把報告說明變成可執行任務</b><p>Gemini 草稿可逐項編輯，確認後才加入團隊清單。</p></div><button class="button button-dark" data-view="ai">建立 AI 草稿 <span>→</span></button></section></div>
      <aside class="stack"><section class="card activity-card"><div class="card-heading"><div><h2>待我處理</h2><p>需要你確認的事項</p></div><span class="count-chip">${pending + unread()}</span></div>${actionItems()}</section>
      <section class="card team-card"><div class="card-heading"><div><h2>小組成員</h2><p>${currentTeam().members.length} 位一起完成報告</p></div><button class="icon-button" data-view="team" aria-label="團隊設定">···</button></div>${currentTeam().members.map(uid=>`<div class="team-person">${person(uid)}<span><b>${esc(userName(uid))}</b><small>${uid === currentTeam().ownerUid ? "組長" : "組員"}</small></span>${uid === data.state.currentUid ? `<span class="you-tag">我</span>` : ""}</div>`).join("")}<button class="invite-link" data-view="team">＋ 邀請組員加入</button></section>
      <section class="card tip-card"><span class="tip-icon">✦</span><b>小提醒</b><p>在通知中心確認收件，組長就能知道訊息已送達；出席回覆則可另外更新。</p></section></aside></div>`;
  }
  function actionItems() {
    const items = [];
    teamMeetings().filter(m => m.status === "published" && (isLeader() ? Object.values(m.responses || {}).some(r => r.receiptStatus === "pending" || r.attendanceStatus === "pending") : (myResponse(m).receiptStatus === "pending" || myResponse(m).attendanceStatus === "pending"))).forEach(m => {
      const waiting = Object.values(m.responses || {}).filter(r => r.receiptStatus === "pending" || r.attendanceStatus === "pending").length;
      const hint = isLeader() ? `${waiting} 位組員尚未完成收件或出席回覆` : (myResponse(m).receiptStatus === "pending" ? "請確認已收到邀請" : "請回覆是否出席");
      items.push(`<button class="action-item" data-action="meeting-detail" data-id="${m.id}"><span class="action-icon purple">▣</span><span><b>${esc(m.title)}</b><small>${hint}</small></span><i>›</i></button>`);
    });
    const mine = teamTasks().filter(t => t.assigneeUid === data.state.currentUid && t.status !== "done" && new Date(t.dueAt) < Date.now());
    mine.slice(0,2).forEach(t=>items.push(`<button class="action-item" data-action="edit-task" data-id="${t.id}"><span class="action-icon orange">!</span><span><b>${esc(t.title)}</b><small>任務期限已過</small></span><i>›</i></button>`));
    return items.join("") || `<div class="empty-state small-empty">太好了，目前沒有待處理提醒。</div>`;
  }
  function meetingSummary(m) {
    const responses = Object.values(m.responses || {});
    const received = responses.filter(r=>r.receiptStatus === "received").length;
    const attending = responses.filter(r=>r.attendanceStatus === "attending").length;
    const list = currentTeam().members.map(uid=>{ const r=m.responses[uid] || {}; return `<div class="roster-row">${person(uid)}<span class="roster-name">${esc(userName(uid))}</span><span class="state ${r.receiptStatus === "received" ? "success" : "waiting"}">${r.receiptStatus === "received" ? "已收到" : "待確認"}</span><span class="state ${r.attendanceStatus === "attending" ? "success" : r.attendanceStatus === "not_attending" ? "muted" : "waiting"}">${r.attendanceStatus === "attending" ? "出席" : r.attendanceStatus === "not_attending" ? "無法出席" : "待回覆"}</span></div>`; }).join("");
    return `<div class="meeting-summary"><div class="meeting-date"><b>${fmt(m.startsAt,{day:"numeric"})}</b><span>${fmt(m.startsAt,{month:"short"})}</span></div><div class="meeting-info"><b>${esc(m.title)}</b><small>${fmt(m.startsAt)} · ${esc(m.location)}</small><p>${esc(m.agenda)}</p></div><button class="button button-outline" data-action="meeting-detail" data-id="${m.id}">查看</button></div><div class="response-summary"><span>收件 ${received}/${currentTeam().members.length}</span><span>出席 ${attending}/${currentTeam().members.length}</span><span>${isLeader() ? "組長檢視中" : "組員回覆狀態"}</span></div>${isLeader() ? `<div class="roster">${list}</div>` : `<div class="member-response">${myResponse(m).receiptStatus === "pending" ? `<button class="button button-primary" data-action="receipt" data-id="${m.id}">確認已收到</button>` : `<span class="pill pill-green">✓ 已確認收到</span>`}${myResponse(m).attendanceStatus === "pending" ? `<button class="button button-soft" data-action="rsvp-yes" data-id="${m.id}">出席</button><button class="button button-plain" data-action="rsvp-no" data-id="${m.id}">無法出席</button>` : `<span class="pill pill-blue">${myResponse(m).attendanceStatus === "attending" ? "已回覆出席" : "已回覆無法出席"}</span>`}</div>`}`;
  }
  function tasksPage() {
    const tasks = teamTasks().slice().sort((a,b)=>new Date(a.dueAt)-new Date(b.dueAt));
    return `${pageHeading("TASK MANAGEMENT", "任務清單", "負責人與期限清楚，團隊進度一起掌握。", `<button class="button button-soft" data-view="ai">✦ Gemini 草稿</button><button class="button button-primary" data-action="new-task">＋ 新增任務</button>`)}
    <section class="card table-card"><div class="toolbar"><div class="filter-tabs"><button class="filter-tab active" data-filter="all">全部 <span>${tasks.length}</span></button><button class="filter-tab" data-filter="todo">待處理</button><button class="filter-tab" data-filter="in_progress">進行中</button><button class="filter-tab" data-filter="overdue">已逾期</button><button class="filter-tab" data-filter="done">已完成</button></div><label class="search-box">⌕ <input id="task-search" placeholder="搜尋任務" aria-label="搜尋任務"></label></div><div class="task-table-head"><span>任務</span><span>負責人</span><span>截止日期</span><span>狀態</span><span>完成</span></div><div id="task-table-body">${tasks.map(t=>taskTableRow(t)).join("") || `<div class="empty-state">尚未新增任務。新增第一項工作，開始分工吧。</div>`}</div></section>
    <div class="helper-note"><span>ⓘ</span> 任務負責人或組長可更新完成狀態；期限提醒會寄給全體組員與任務負責人。</div>`;
  }
  function taskTableRow(t) { const allowed = t.assigneeUid === data.state.currentUid || isLeader(); return `<div class="task-table-row" data-task-status="${t.status}" data-task-overdue="${t.status !== "done" && new Date(t.dueAt) < new Date()}"><div class="table-task-title"><button class="task-check ${t.status === "done" ? "checked" : ""}" data-action="toggle-task" data-id="${t.id}" ${allowed ? "" : "disabled"}>${t.status === "done" ? "✓" : ""}</button><button data-action="edit-task" data-id="${t.id}">${esc(t.title)}</button><small>${esc(t.description || "尚無任務描述")}</small></div><span class="table-person">${person(t.assigneeUid)} ${esc(userName(t.assigneeUid))}</span><span class="table-date ${new Date(t.dueAt) < new Date() && t.status !== "done" ? "overdue-text" : ""}">${fmt(t.dueAt,{year:"numeric",month:"numeric",day:"numeric"})}</span><span>${statusLabel(t)}</span><span>${allowed ? `<button class="toggle ${t.status === "done" ? "on" : ""}" data-action="toggle-task" data-id="${t.id}" aria-label="切換任務完成狀態"></button>` : `<span class="muted-caption">限負責人</span>`}</span></div>`; }
  function meetingsPage() {
    const meetings = teamMeetings().slice().sort((a,b)=>new Date(a.startsAt)-new Date(b.startsAt));
    const proposed = meetings.filter(m=>m.status === "pending_approval");
    const published = meetings.filter(m=>m.status === "published");
    return `${pageHeading("DISCUSSION PLANNER", "討論安排", "每位組員都能提出討論，由組長確認後通知全組。", `<button class="button button-primary" data-action="new-meeting">＋ 提出討論</button>`)}
    ${proposed.length && isLeader() ? `<section class="card proposal-section"><div class="card-heading"><div><h2>待組長確認</h2><p>${proposed.length} 個討論提案等待處理</p></div><span class="pill pill-amber">待審核</span></div><div class="proposal-list">${proposed.map(m=>`<article class="proposal-card"><div class="proposal-card-top"><span class="proposal-symbol">✦</span><div><b>${esc(m.title)}</b><small>${esc(userName(m.proposedByUid))} 提出 · ${fmt(m.startsAt)}</small></div><span class="pill pill-amber">待確認</span></div><p>${esc(m.agenda || "尚未填寫議程")}</p><div class="proposal-actions"><button class="button button-primary" data-action="approve-meeting" data-id="${m.id}">確認並發布</button><button class="button button-outline" data-action="reject-meeting" data-id="${m.id}">退回提案</button><button class="button button-plain" data-action="meeting-detail" data-id="${m.id}">查看內容</button></div></article>`).join("")}</div></section>` : ""}
    <div class="section-label">已發布討論 <span>${published.length}</span></div><div class="meeting-grid">${published.map(m=>meetingCard(m)).join("") || `<section class="card empty-state">還沒有已發布的討論，先提出一個時間吧。</section>`}</div>
    ${meetings.some(m=>["rejected","cancelled","ended"].includes(m.status)) ? `<div class="section-label muted-section">過往與取消</div><div class="past-list">${meetings.filter(m=>["rejected","cancelled","ended"].includes(m.status)).map(m=>`<div class="past-row"><b>${esc(m.title)}</b><span>${fmt(m.startsAt)}</span><span class="pill pill-muted">${m.status === "rejected" ? "已退回" : m.status === "cancelled" ? "已取消" : "已結束"}</span></div>`).join("")}</div>` : ""}`;
  }
  function meetingCard(m) {
    const mine = myResponse(m); const received = Object.values(m.responses || {}).filter(r=>r.receiptStatus === "received").length; const attend = Object.values(m.responses || {}).filter(r=>r.attendanceStatus === "attending").length;
    return `<article class="meeting-card"><div class="meeting-card-head"><div class="calendar-block"><b>${fmt(m.startsAt,{day:"numeric"})}</b><span>${fmt(m.startsAt,{month:"short"})}</span></div><span class="pill pill-green">已發布</span></div><h2>${esc(m.title)}</h2><div class="meeting-detail-line">◷ ${fmt(m.startsAt)} — ${fmt(m.endsAt,{hour:"2-digit",minute:"2-digit",hour12:false})}</div><div class="meeting-detail-line">⌖ ${esc(m.location || "地點待補")}</div><p class="meeting-agenda">${esc(m.agenda || "尚未填寫議程")}</p><div class="meeting-progress"><span>收件 ${received}/${currentTeam().members.length}</span><span>出席 ${attend}/${currentTeam().members.length}</span></div>${!isLeader() ? `<div class="member-response compact-response">${mine.receiptStatus === "pending" ? `<button class="button button-primary" data-action="receipt" data-id="${m.id}">已收到</button>` : `<span class="pill pill-green">已收到</span>`}${mine.attendanceStatus === "pending" ? `<button class="button button-soft" data-action="rsvp-yes" data-id="${m.id}">出席</button><button class="button button-plain" data-action="rsvp-no" data-id="${m.id}">無法出席</button>` : `<span class="pill pill-blue">${mine.attendanceStatus === "attending" ? "出席" : "無法出席"}</span>`}</div>` : `<button class="button button-outline full-button" data-action="meeting-detail" data-id="${m.id}">檢視組員狀態</button>`}<div class="meeting-card-foot"><span>${esc(userName(m.proposedByUid))} 提出</span>${isLeader() ? `<button class="text-button" data-action="edit-meeting" data-id="${m.id}">管理討論</button>` : `<button class="text-button" data-action="meeting-detail" data-id="${m.id}">查看詳情</button>`}</div></article>`;
  }
  function notificationsPage() {
    const list = data.state.notifications.filter(n=>n.teamId === currentTeam().id);
    return `${pageHeading("NOTIFICATION CENTER", "通知中心", "任務期限、討論邀請與狀態更新都集中在這裡。", `<button class="button button-outline" data-action="mark-all">全部標為已讀</button>`)}
      <section class="card notification-list">${list.map(n=>`<article class="notification-item ${n.read ? "read" : "unread"}"><span class="notification-icon ${n.type === "meeting" ? "purple" : "orange"}">${n.type === "meeting" ? "▣" : "◷"}</span><div class="notification-copy"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><small>${fmt(n.createdAt,{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false})}</small></div><button class="button button-outline" data-action="open-notification" data-id="${n.id}">查看</button>${n.read ? "" : `<i class="unread-dot"></i>`}</article>`).join("") || `<div class="empty-state">目前沒有通知。</div>`}</section>`;
  }
  function teamPage() {
    const team = currentTeam();
    return `${pageHeading("TEAM SETTINGS", "團隊設定", "管理邀請與成員；每個團隊的任務與討論彼此獨立。", `<button class="button button-primary" data-action="create-team">＋ 建立團隊</button>`)}
      <div class="settings-layout"><section class="card settings-card"><div class="card-heading"><div><h2>基本資料</h2><p>${isLeader() ? "這些資訊會顯示在團隊工作空間" : "只有組長可以修改團隊資料"}</p></div></div><form id="team-name-form" class="form-grid"><label class="form-field full"><span>團隊名稱</span><input name="name" required maxlength="50" value="${esc(team.name)}" ${isLeader() ? "" : "disabled"}></label><div class="full">${isLeader() ? `<button class="button button-primary">儲存變更</button>` : ""}</div></form></section>
      <section class="card settings-card"><div class="card-heading"><div><h2>邀請組員</h2><p>分享代碼，讓組員登入後加入團隊</p></div></div><div class="invite-code"><span>${esc(team.inviteCode)}</span><button class="button button-outline" data-action="copy-invite">複製</button>${isLeader() ? `<button class="button button-plain" data-action="rotate-invite">換發</button>` : ""}</div><p class="helper-note">${isLeader() ? "換發後舊邀請碼立即失效。" : "邀請碼由組長管理。"}</p><div class="join-team"><label class="form-field"><span>加入其他團隊</span><input id="join-code" placeholder="輸入邀請碼"></label><button class="button button-soft" data-action="join-team">加入</button></div></section>
      <section class="card settings-card full-span"><div class="card-heading"><div><h2>團隊成員</h2><p>${team.members.length} 位成員</p></div></div>${team.members.map(uid=>`<div class="member-setting-row">${person(uid)}<div><b>${esc(userName(uid))}${uid === data.state.currentUid ? "（我）" : ""}</b><small>${esc(data.state.users.find(u=>u.uid===uid)?.email || "")}</small></div><span class="role-chip">${uid === team.ownerUid ? "組長" : "組員"}</span></div>`).join("")}</section></div>`;
  }
  function settingsPage() {
    const pref = data.currentPreferences;
    return `${pageHeading("PERSONAL SETTINGS", "通知偏好", "選擇你想收到通知的方式；站內通知會一直保留。", `<span class="saved-label">✓ 自動儲存</span>`)}
      <div class="settings-layout"><section class="card settings-card full-span"><div class="card-heading"><div><h2>通知管道</h2><p>偏好只套用於你自己的帳號</p></div></div><div class="preference-row"><span class="preference-icon email">✉</span><div><b>電子郵件</b><small>網頁關閉時，仍可收到任務與討論提醒</small></div><button class="toggle ${pref.emailEnabled ? "on" : ""}" data-action="toggle-pref" data-key="emailEnabled" role="switch" aria-checked="${pref.emailEnabled}"></button></div><div class="preference-row"><span class="preference-icon push">⌁</span><div><b>瀏覽器推播</b><small>裝置與瀏覽器支援時，即時推送重要提醒</small></div><button class="toggle ${pref.pushEnabled ? "on" : ""}" data-action="toggle-pref" data-key="pushEnabled" role="switch" aria-checked="${pref.pushEnabled}"></button></div><div class="browser-note"><span>ⓘ</span><span>本原型會模擬偏好切換，不會實際寄出郵件或推播。正式版需授權瀏覽器通知。</span></div></section>
      <section class="card settings-card full-span"><div class="card-heading"><div><h2>提醒節奏</h2><p>正式版排程設定參考</p></div></div><div class="schedule-row"><span>任務截止日</span><b>3 天前 · 1 天前 · 當天</b><small>通知全體組員與任務負責人</small></div><div class="schedule-row"><span>收件確認</span><b>每 24 小時</b><small>成員按「已收到」後停止提醒</small></div><div class="schedule-row"><span>出席回覆</span><b>每 24 小時</b><small>回覆或討論開始後停止提醒</small></div></section></div>`;
  }
  function aiPage() {
    return `${pageHeading("AI TASK DRAFT", "Gemini 任務草稿", "把報告說明整理成工作清單；確認之前不會加入正式任務。", `<button class="button button-outline" data-view="tasks">返回任務</button>`)}
      <div class="ai-layout"><section class="card ai-form-card"><div class="card-heading"><div><h2>描述這次報告</h2><p>提供主題、交付內容與總期限，草稿會以建議方式呈現。</p></div><span class="ai-round-icon">✦</span></div><form id="ai-form"><label class="form-field"><span>報告說明 <i>必填</i></span><textarea name="prompt" rows="7" required placeholder="例如：我們要做一份校園永續飲食提案，包含現況分析、問卷、訪談與改善建議，最後要完成 10 分鐘簡報。"></textarea><small>請勿輸入不必要的個人敏感資料。</small></label><label class="form-field"><span>報告總截止日 <i>必填</i></span><input type="date" name="deadline" required value="${new Date(Date.now()+14*86400000).toISOString().slice(0,10)}"></label><button class="button button-primary full-button">✦ 產生任務草稿</button><p class="simulation-note">目前使用本機模擬服務；正式版再串接 Gemini。</p></form></section><section class="draft-column" id="draft-results"><div class="draft-placeholder"><span>✦</span><b>你的草稿會出現在這裡</b><p>你可以先逐項檢查、調整負責人與期限，再選擇要加入的項目。</p></div></section></div>`;
  }

  function render() {
    if (!data.state.signedIn) { app.innerHTML = loginPage(); return; }
    if (data.state.loading) { app.innerHTML = `<main class="onboarding-screen"><section class="card onboarding-card"><div class="brand-icon large">一</div><h1>正在載入你的團隊</h1><p>正在從 TEAMSPACE Firestore 讀取帳號資料。</p></section></main>`; return; }
    if (!currentTeam()) { app.innerHTML = noTeamPage(); return; }
    const pages = { home: homePage, tasks: tasksPage, meetings: meetingsPage, notifications: notificationsPage, team: teamPage, settings: settingsPage, ai: aiPage };
    app.innerHTML = shell((pages[data.state.activeView] || homePage)());
  }
  function loginPage() { return `<main class="login-screen"><div class="login-art"><div class="login-brand"><span class="brand-icon">一</span><b>一起交差</b></div><div class="login-message"><span class="eyebrow">TEAMWORK, MADE CLEAR</span><h1>每份努力，<br>都能好好交棒。</h1><p>把任務期限、討論邀請與進度回覆放在同一個地方。一起完成，也一起準時交差。</p><div class="login-orbit"><span>✓</span><span>⌁</span><span>▣</span><i></i></div></div><small>課堂小組協作空間 · Firebase 雲端同步</small></div><section class="login-panel"><div class="login-card"><div class="brand-icon large">一</div><div class="eyebrow">WELCOME BACK</div><h2>登入你的工作空間</h2><p>使用 Google 帳號繼續協作</p><button class="google-button" data-action="login"><span>G</span>以 Google 帳號登入</button><small>使用 TEAMSPACE Firebase Authentication；團隊與任務儲存於 Firestore。</small></div><div class="login-panel-foot">安全登入 · 團隊資料僅供成員查看</div></section></main>`; }

  function noTeamPage() { return `<main class="onboarding-screen"><section class="card onboarding-card"><div class="brand-icon large">一</div><div class="eyebrow">YOUR WORKSPACE</div><h1>歡迎，${esc(data.currentUser?.name || "Google 使用者")}</h1><p>建立一個新團隊，或輸入組長提供的邀請碼加入。</p>${data.state.error ? `<div class="alert-strip firebase-error"><span>!</span><div><b>無法載入團隊</b><small>${esc(data.state.error)}</small></div></div>` : ""}<form id="create-team-form" class="onboarding-form"><label class="form-field"><span>新團隊名稱</span><input name="name" required maxlength="50" placeholder="例如：期末專題小組"></label><button class="button button-primary">建立團隊並成為組長</button></form><div class="onboarding-divider">或加入現有團隊</div><form id="join-team-form" class="onboarding-form"><label class="form-field"><span>團隊邀請碼</span><input name="code" required placeholder="輸入組長分享的邀請碼"></label><button class="button button-soft">加入團隊</button></form><button class="logout-link onboarding-logout" data-action="logout">登出</button></section></main>`; }

  function openDialog(html, wide = false) { dialog.className = `dialog ${wide ? "dialog-wide" : ""}`; dialog.innerHTML = `<button class="dialog-close" data-action="close-dialog" aria-label="關閉">×</button>${html}`; dialog.showModal(); }
  function taskDialog(task) {
    const t = task || { title: "", description: "", assigneeUid: data.state.currentUid, dueAt: new Date(Date.now()+86400000).toISOString(), status: "todo" };
    const canSetStatus = !task || task.assigneeUid === data.state.currentUid || isLeader();
    const canDelete = task && (isLeader() || task.createdByUid === data.state.currentUid);
    const localDate = new Date(t.dueAt); localDate.setMinutes(localDate.getMinutes()-localDate.getTimezoneOffset());
    openDialog(`<div class="eyebrow">${task ? "EDIT TASK" : "NEW TASK"}</div><h2>${task ? "編輯任務" : "新增任務"}</h2><p class="dialog-intro">每項任務都要有明確負責人與截止日。</p><form id="task-form" data-id="${task?.id || ""}"><label class="form-field"><span>任務名稱 <i>必填</i></span><input name="title" required maxlength="100" value="${esc(t.title)}" placeholder="例如：整理訪談逐字稿"></label><label class="form-field"><span>任務說明</span><textarea name="description" rows="3" placeholder="補充交付內容或注意事項">${esc(t.description)}</textarea></label><div class="two-fields"><label class="form-field"><span>負責人 <i>必填</i></span><select name="assigneeUid" required>${currentTeam().members.map(uid=>`<option value="${uid}" ${uid === t.assigneeUid ? "selected" : ""}>${esc(userName(uid))}</option>`).join("")}</select></label><label class="form-field"><span>截止日期 <i>必填</i></span><input type="datetime-local" name="dueAt" required value="${localDate.toISOString().slice(0,16)}"></label></div><label class="form-field"><span>狀態${canSetStatus ? "" : "（僅負責人或組長可更新）"}</span><select name="status" ${canSetStatus ? "" : "disabled"}><option value="todo" ${t.status === "todo" ? "selected" : ""}>待處理</option><option value="in_progress" ${t.status === "in_progress" ? "selected" : ""}>進行中</option><option value="done" ${t.status === "done" ? "selected" : ""}>已完成</option></select></label><div class="dialog-actions">${canDelete ? `<button type="button" class="button button-plain danger-text" data-action="delete-task" data-id="${task.id}">刪除任務</button>` : ""}<button type="button" class="button button-outline" data-action="close-dialog">取消</button><button class="button button-primary">儲存任務</button></div></form>`, true);
  }
  function meetingDialog() {
    const next = new Date(Date.now()+86400000); next.setHours(19,30,0,0); const dateValue = new Date(next.getTime()-next.getTimezoneOffset()*60000).toISOString().slice(0,16);
    openDialog(`<div class="eyebrow">DISCUSSION PROPOSAL</div><h2>提出討論</h2><p class="dialog-intro">送出後會交由組長確認，核准發布才會通知全組。</p><form id="meeting-form"><label class="form-field"><span>討論主題 <i>必填</i></span><input name="title" required maxlength="100" placeholder="例如：確認報告大綱與分工"></label><div class="two-fields"><label class="form-field"><span>開始時間 <i>必填</i></span><input name="startsAt" type="datetime-local" required value="${dateValue}"></label><label class="form-field"><span>結束時間 <i>必填</i></span><input name="endsAt" type="datetime-local" required value="${new Date(next.getTime()+90*60000-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)}"></label></div><label class="form-field"><span>地點／視訊連結 <i>必填</i></span><input name="location" required placeholder="教室、討論室或會議連結"></label><label class="form-field"><span>討論議程</span><textarea name="agenda" rows="3" placeholder="列出希望討論的內容"></textarea></label><div class="dialog-actions"><button type="button" class="button button-outline" data-action="close-dialog">取消</button><button class="button button-primary">送交組長確認</button></div></form>`, true);
  }
  function meetingDetail(id) {
    const m = teamMeetings().find(x=>x.id===id); if (!m) return;
    const roster = currentTeam().members.map(uid=>{const r=m.responses?.[uid]||{};return `<div class="detail-roster-row">${person(uid)}<b>${esc(userName(uid))}</b><span class="state ${r.receiptStatus === "received" ? "success" : "waiting"}">${r.receiptStatus === "received" ? `已收到 ${r.receivedAt ? fmt(r.receivedAt) : ""}` : "待確認收件"}</span><span class="state ${r.attendanceStatus === "attending" ? "success" : r.attendanceStatus === "not_attending" ? "muted" : "waiting"}">${r.attendanceStatus === "attending" ? "出席" : r.attendanceStatus === "not_attending" ? "無法出席" : "待回覆"}</span></div>`}).join("");
    openDialog(`<div class="eyebrow">DISCUSSION DETAILS</div><h2>${esc(m.title)}</h2><p class="dialog-intro">${fmt(m.startsAt)} – ${fmt(m.endsAt,{hour:"2-digit",minute:"2-digit",hour12:false})} · ${esc(m.location)}</p><div class="detail-block"><b>討論議程</b><p>${esc(m.agenda || "尚未填寫議程")}</p></div>${isLeader() ? `<div class="detail-block"><b>成員收件與出席狀態</b><div class="detail-roster">${roster}</div></div>` : `<div class="dialog-actions">${myResponse(m).receiptStatus === "pending" ? `<button class="button button-primary" data-action="receipt" data-id="${m.id}">確認已收到</button>` : `<span class="pill pill-green">✓ 已確認收到</span>`}${myResponse(m).attendanceStatus === "pending" ? `<button class="button button-soft" data-action="rsvp-yes" data-id="${m.id}">出席</button><button class="button button-outline" data-action="rsvp-no" data-id="${m.id}">無法出席</button>` : `<span class="pill pill-blue">${myResponse(m).attendanceStatus === "attending" ? "已回覆出席" : "已回覆無法出席"}</span>`}</div>`}<div class="dialog-actions"><button class="button button-outline" data-action="close-dialog">關閉</button>${isLeader() && m.status === "published" ? `<button class="button button-plain danger-text" data-action="cancel-meeting" data-id="${m.id}">取消討論</button><button class="button button-primary" data-action="edit-meeting" data-id="${m.id}">編輯討論</button>` : ""}</div>`, true);
  }
  function editMeeting(id) { const m=teamMeetings().find(x=>x.id===id); if(!m)return; const start=new Date(m.startsAt),end=new Date(m.endsAt); const local=d=>{d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)}; openDialog(`<div class="eyebrow">EDIT DISCUSSION</div><h2>編輯已發布討論</h2><p class="dialog-intro">儲存後會通知全體組員。</p><form id="meeting-edit-form" data-id="${m.id}"><label class="form-field"><span>討論主題</span><input name="title" required value="${esc(m.title)}"></label><div class="two-fields"><label class="form-field"><span>開始時間</span><input name="startsAt" type="datetime-local" required value="${local(start)}"></label><label class="form-field"><span>結束時間</span><input name="endsAt" type="datetime-local" required value="${local(end)}"></label></div><label class="form-field"><span>地點／視訊連結</span><input name="location" required value="${esc(m.location)}"></label><label class="form-field"><span>議程</span><textarea name="agenda" rows="3">${esc(m.agenda)}</textarea></label><div class="dialog-actions"><button type="button" class="button button-outline" data-action="close-dialog">取消</button><button class="button button-primary">儲存並通知全組</button></div></form>`,true); }

  document.addEventListener("click", async event => {
    try {
    const viewBtn = event.target.closest("[data-view]");
    if (viewBtn) { event.preventDefault(); await setView(viewBtn.dataset.view); return; }
    const btn = event.target.closest("[data-action]"); if (!btn) return;
    const action = btn.dataset.action; const id = btn.dataset.id;
    if (action === "new-task") taskDialog();
    if (action === "edit-task") taskDialog(teamTasks().find(t=>t.id===id));
    if (action === "new-meeting") meetingDialog();
    if (action === "meeting-detail") meetingDetail(id);
    if (action === "edit-meeting") editMeeting(id);
    if (action === "close-dialog") dialog.close();
    if (action === "toggle-task") { const t=teamTasks().find(x=>x.id===id); if(!t || !(t.assigneeUid===data.state.currentUid || isLeader())) return toast("只有任務負責人或組長可更新狀態。"); await data.updateTask(id,{status:t.status === "done" ? "todo" : "done"}); toast(t.status === "done" ? "任務已重新開啟" : "任務已標記完成"); render(); }
    if (action === "delete-task") { if(!confirm("確定刪除這項任務？刪除後團隊成員都看不到它。")) return; await data.deleteTask(id); dialog.close(); render(); toast("任務已從 Firestore 刪除。"); }
    if (action === "receipt") { await data.respond(id,{receiptStatus:"received",receivedAt:new Date().toISOString()}); await data.addNotification({type:"meeting",entityId:id,title:"已確認收到",body:"你已確認收到討論通知。"}); toast("已確認收到；收件提醒已停止。"); dialog.close(); render(); }
    if (action === "rsvp-yes" || action === "rsvp-no") { await data.respond(id,{attendanceStatus:action === "rsvp-yes" ? "attending" : "not_attending",respondedAt:new Date().toISOString()}); toast("出席狀態已更新，後續提醒已停止。"); dialog.close(); render(); }
    if (action === "approve-meeting") { if(!isLeader())return toast("只有組長可以確認並發布討論。"); await data.updateMeeting(id,{status:"published",approvedByUid:data.state.currentUid}); await data.addNotification({type:"meeting",entityId:id,title:"討論已發布",body:`${teamMeetings().find(m=>m.id===id)?.title} 已確認發布，請回覆收件與出席狀態。`}); toast("討論已發布，已為組員建立回覆狀態。"); render(); }
    if (action === "reject-meeting") { if(!isLeader())return toast("只有組長可以退回討論提案。"); const reason=prompt("請輸入退回原因（可留白）："); if(reason===null)return; await data.updateMeeting(id,{status:"rejected",reviewNote:reason}); toast("已退回提案。"); render(); }
    if (action === "cancel-meeting") { if(!isLeader())return toast("只有組長可以取消已發布討論。"); if(confirm("確定取消這場討論？組員會收到更新。")){await data.updateMeeting(id,{status:"cancelled",cancelledAt:new Date().toISOString()});await data.addNotification({type:"meeting",entityId:id,title:"討論已取消",body:"組長取消了這場討論安排。"});dialog.close();toast("討論已取消並通知組員。");render();} }
    if (action === "toggle-pref") { const key=btn.dataset.key; await data.setPreference(key,!data.currentPreferences[key]); toast("通知偏好已儲存。"); render(); }
    if (action === "mark-all") { await Promise.all(data.state.notifications.filter(n=>n.teamId===currentTeam().id).map(n=>data.markRead(n.id))); render(); toast("通知已全部標為已讀。"); }
    if (action === "open-notification") { const n=data.state.notifications.find(x=>x.id===id); await data.markRead(id); if(n?.type === "meeting") {const m=teamMeetings().find(x=>x.id===n.entityId);render(); if(m?.status === "published") meetingDetail(m.id); else setView("meetings");} else {render(); await setView("tasks");} }
    if (action === "copy-invite") { try { await navigator.clipboard.writeText(currentTeam().inviteCode); toast("邀請碼已複製。"); } catch { prompt("請複製邀請碼：",currentTeam().inviteCode); } }
    if (action === "rotate-invite") { if(!isLeader())return toast("只有組長可以管理邀請碼。"); if(confirm("換發後舊邀請碼會立即失效，確定繼續？")){await data.rotateInvite();render();toast("邀請碼已換發。");} }
    if (action === "create-team") { const name=prompt("輸入新團隊名稱："); if(name?.trim()){await data.createTeam(name.trim());render();toast("新團隊已建立。");} }
    if (action === "join-team") { const input=document.querySelector("#join-code"); try {const team=await data.joinTeam(input.value);render();toast(`已加入「${team.name}」。`);} catch(e){toast(e.message);} }
    if (action === "login") {
      try {
        if (!window.FirebaseAuth) throw new Error("Firebase 登入服務尚未載入，請重新整理頁面。");
        await window.FirebaseAuth.signIn();
      } catch (error) {
        const messages = {
          "auth/popup-closed-by-user": "登入視窗已關閉。",
          "auth/popup-blocked": "瀏覽器封鎖了登入視窗，請允許彈出視窗後重試。",
          "auth/unauthorized-domain": "目前網站網域尚未加入 Firebase 授權網域。",
          "auth/operation-not-allowed": "Firebase 專案尚未啟用 Google 登入。"
        };
        toast(messages[error.code] || error.message || "Google 登入失敗，請稍後重試。");
      }
    }
    if (action === "logout") {
      try { await window.FirebaseAuth?.signOut(); }
      catch (error) { toast(error.message || "登出失敗，請稍後重試。"); }
    }
    } catch (error) { toast(error.message || "操作失敗，請稍後重試。"); }
  });

  document.addEventListener("change", async event => {
    if (event.target.id === "team-select") { try { await data.setTeam(event.target.value); render(); } catch (error) { toast(error.message); } }
    if (event.target.id === "task-search") applyTaskFilter();
  });
  document.addEventListener("input", event => { if(event.target.id === "task-search") applyTaskFilter(); });
  document.addEventListener("click", event => {
    const tab=event.target.closest("[data-filter]"); if(!tab)return;
    document.querySelectorAll("[data-filter]").forEach(t=>t.classList.toggle("active",t===tab)); applyTaskFilter(tab.dataset.filter);
  });
  function applyTaskFilter(filter) {
    const q=(document.querySelector("#task-search")?.value || "").toLowerCase(); const selected=filter || document.querySelector(".filter-tab.active")?.dataset.filter || "all";
    document.querySelectorAll(".task-table-row").forEach(row=>{const matchFilter=selected === "all" || (selected === "overdue" ? row.dataset.taskOverdue === "true" : row.dataset.taskStatus === selected); const matchText=row.textContent.toLowerCase().includes(q); row.hidden=!(matchFilter && matchText);});
  }
  document.addEventListener("submit", async event => {
    try {
    event.preventDefault(); const form=event.target; const values=Object.fromEntries(new FormData(form).entries());
    if(form.id === "create-team-form") { await data.createTeam(values.name); render(); toast("團隊已建立；可複製邀請碼邀請組員。"); }
    if(form.id === "join-team-form") { const team=await data.joinTeam(values.code); render(); toast(`已加入「${team.name}」。`); }
    if(form.id === "task-form") { const dueAt=new Date(values.dueAt); const old=form.dataset.id ? teamTasks().find(t=>t.id===form.dataset.id) : null; const allowed=!old || old.assigneeUid===data.state.currentUid || isLeader(); const payload={title:values.title.trim(),description:values.description.trim(),assigneeUid:values.assigneeUid,dueAt:dueAt.toISOString(),status:allowed ? (values.status || old?.status || "todo") : old.status}; if(form.dataset.id) await data.updateTask(form.dataset.id,payload); else await data.createTask(payload); dialog.close(); render(); toast(form.dataset.id ? "任務已更新。" : "任務已建立並同步至 Firestore。"); }
    if(form.id === "meeting-form") { const startsAt=new Date(values.startsAt),endsAt=new Date(values.endsAt); if(endsAt<=startsAt)return toast("結束時間需晚於開始時間。"); const meeting=await data.createMeeting({title:values.title.trim(),startsAt:startsAt.toISOString(),endsAt:endsAt.toISOString(),location:values.location.trim(),agenda:values.agenda.trim()}); await data.addNotification({type:"meeting",entityId:meeting.id,title:"新討論提案待審核",body:`${data.currentUser.name} 提出「${meeting.title}」，等待組長確認。`}); dialog.close();render();toast("已送交組長確認，發布前不會通知全組。"); }
    if(form.id === "meeting-edit-form") { const startsAt=new Date(values.startsAt),endsAt=new Date(values.endsAt); if(endsAt<=startsAt)return toast("結束時間需晚於開始時間。"); await data.updateMeeting(form.dataset.id,{title:values.title.trim(),startsAt:startsAt.toISOString(),endsAt:endsAt.toISOString(),location:values.location.trim(),agenda:values.agenda.trim()}); await data.addNotification({type:"meeting",entityId:form.dataset.id,title:"討論內容已更新",body:"組長更新了已發布討論，請查看最新時間與地點。"});dialog.close();render();toast("討論已更新，已建立全組通知。"); }
    if(form.id === "team-name-form") { await data.updateTeamName(values.name); render(); toast("團隊名稱已更新並同步。"); }
    if(form.id === "ai-form") generateDraft(values);
    } catch (error) { toast(error.message || "儲存失敗，請稍後重試。"); }
  });
  function generateDraft(values) {
    const box=document.querySelector("#draft-results"); if(!box)return;
    const words=values.prompt.split(/[，。；、\n]/).map(x=>x.trim()).filter(x=>x.length>3);
    const proposals=(words.length ? words.slice(0,4).map((w,i)=>w.length>30?w.slice(0,30)+"…":w) : ["確認報告方向","蒐集與整理資料","完成簡報初稿","準備口頭報告"]).map((title,i)=>{const date=new Date(`${values.deadline}T23:59`);date.setDate(date.getDate()-Math.max(0,(3-i)*2));return {title:title.replace(/^(我們要|包含|最後要|需要)/,""),dueAt:date.toISOString(),assigneeUid:""};});
    box.innerHTML=`<section class="card draft-results-card"><div class="card-heading"><div><h2>草稿建議</h2><p>請檢查內容、指派負責人後再選擇採用項目</p></div><span class="simulated-tag">模擬生成</span></div><div class="draft-items">${proposals.map((p,i)=>`<article class="draft-item" data-draft-index="${i}"><label class="draft-check"><input type="checkbox" checked><span></span></label><div class="draft-item-fields"><label class="form-field"><span>任務名稱</span><input data-draft-title value="${esc(p.title)}" required></label><div class="two-fields"><label class="form-field"><span>建議期限</span><input data-draft-due type="date" value="${p.dueAt.slice(0,10)}" required></label><label class="form-field"><span>負責人（確認前請指派）</span><select data-draft-owner><option value="">選擇負責人</option>${currentTeam().members.map(uid=>`<option value="${uid}">${esc(userName(uid))}</option>`).join("")}</select></label></div></div></article>`).join("")}</div><div class="draft-footer"><small>未勾選的項目不會建立；草稿不會自動保存為正式任務。</small><button class="button button-primary" data-action="accept-drafts">採用已選項目</button></div></section>`;
    box.dataset.drafts="true"; toast("模擬任務草稿已產生，請先檢查並指派負責人。");
  }
  document.addEventListener("click", async event => {
    try {
    const btn=event.target.closest('[data-action="accept-drafts"]');if(!btn)return;
    const items=[...document.querySelectorAll(".draft-item")].filter(x=>x.querySelector("input[type=checkbox]").checked);
    if(!items.length)return toast("請至少選擇一項草稿。");
    if(items.some(x=>!x.querySelector("[data-draft-title]").value.trim()||!x.querySelector("[data-draft-owner]").value))return toast("請為每個採用的草稿填寫名稱並指派負責人。");
    for(const item of items){const due=new Date(`${item.querySelector("[data-draft-due]").value}T23:59`);await data.createTask({title:item.querySelector("[data-draft-title]").value.trim(),description:"由 Gemini 任務草稿確認採用",assigneeUid:item.querySelector("[data-draft-owner]").value,dueAt:due.toISOString(),status:"todo"});}
    await setView("tasks");toast(`已建立 ${items.length} 項任務並同步至 Firestore。`);
    } catch (error) { toast(error.message || "草稿任務儲存失敗。"); }
  });

  dialog.addEventListener("click", event => { if(event.target === dialog) dialog.close(); });
  window.addEventListener("firebase-auth-state", async event => {
    try {
      if (event.detail) await data.setAuthenticatedUser(event.detail);
      else await data.clearAuthenticatedUser();
    } catch (error) {
      data.state.loading = false;
      data.state.error = error.code === "permission-denied" ? "Firestore 權限規則尚未允許讀取帳號資料。" : (error.message || "載入帳號資料失敗。");
    }
    render();
  });
  window.addEventListener("firebase-auth-error", event => {
    data.state.error = event.detail?.message || "Firebase Authentication 初始化失敗。";
    render();
  });
  window.addEventListener("data-changed", render);
  render();
})();
