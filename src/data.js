/* Simulated data/service layer. Replace methods here with Firebase adapters later. */
(() => {
  const KEY = "yjq-demo-v1";
  const today = new Date();
  const day = (delta, hour = 23, minute = 59) => {
    const value = new Date(today);
    value.setDate(value.getDate() + delta);
    value.setHours(hour, minute, 0, 0);
    return value.toISOString();
  };
  const makeSeed = () => ({
    signedIn: true,
    currentUid: "u-lin",
    currentTeamId: "team-final",
    users: [
      { uid: "u-lin", name: "林思妤", email: "siyu.lin@example.edu", role: "leader", initials: "林" },
      { uid: "u-chen", name: "陳柏安", email: "poan.chen@example.edu", role: "member", initials: "陳" },
      { uid: "u-wu", name: "吳佳玲", email: "jialing.wu@example.edu", role: "member", initials: "吳" },
      { uid: "u-huang", name: "黃子庭", email: "ziting.huang@example.edu", role: "member", initials: "黃" }
    ],
    teams: [{ id: "team-final", name: "期末專題小組", inviteCode: "YJQ-2026", createdAt: new Date().toISOString(), members: ["u-lin", "u-chen", "u-wu", "u-huang"] }],
    tasks: [
      { id: "t1", teamId: "team-final", title: "完成使用者訪談摘要", description: "整理三位受訪者的共通需求與洞察。", assigneeUid: "u-chen", dueAt: day(1), status: "in_progress", createdByUid: "u-lin", createdAt: new Date().toISOString() },
      { id: "t2", teamId: "team-final", title: "整理簡報視覺風格", description: "統一色彩、字級與圖表版型。", assigneeUid: "u-lin", dueAt: day(3), status: "todo", createdByUid: "u-wu", createdAt: new Date().toISOString() },
      { id: "t3", teamId: "team-final", title: "完成研究方法初稿", description: "補上研究流程與招募條件。", assigneeUid: "u-wu", dueAt: day(-1), status: "todo", createdByUid: "u-lin", createdAt: new Date().toISOString() },
      { id: "t4", teamId: "team-final", title: "彙整參考資料", description: "補齊文獻引用與來源連結。", assigneeUid: "u-huang", dueAt: day(5), status: "done", createdByUid: "u-chen", createdAt: new Date().toISOString() }
    ],
    meetings: [
      { id: "m1", teamId: "team-final", title: "期末報告進度討論", startsAt: day(1, 19, 30), endsAt: day(1, 21), location: "圖書館 3 樓討論室 B", agenda: "訪談摘要確認、簡報分工、下週里程碑", status: "published", proposedByUid: "u-chen", createdAt: new Date().toISOString(), responses: {
        "u-lin": { receiptStatus: "received", receivedAt: new Date().toISOString(), attendanceStatus: "attending", respondedAt: new Date().toISOString() },
        "u-chen": { receiptStatus: "received", receivedAt: new Date().toISOString(), attendanceStatus: "attending", respondedAt: new Date().toISOString() },
        "u-wu": { receiptStatus: "pending", attendanceStatus: "pending" },
        "u-huang": { receiptStatus: "received", receivedAt: new Date().toISOString(), attendanceStatus: "pending" }
      } },
      { id: "m2", teamId: "team-final", title: "確認報告架構與章節", startsAt: day(4, 18, 30), endsAt: day(4, 20), location: "Google Meet", agenda: "報告架構、資料缺口、期末時程", status: "pending_approval", proposedByUid: "u-wu", createdAt: new Date().toISOString(), responses: {} }
    ],
    notifications: [
      { id: "n1", teamId: "team-final", type: "meeting", entityId: "m1", title: "討論邀請待確認", body: "期末報告進度討論・明晚 19:30", createdAt: new Date().toISOString(), read: false },
      { id: "n2", teamId: "team-final", type: "task", entityId: "t1", title: "任務即將到期", body: "完成使用者訪談摘要・明天到期", createdAt: new Date(Date.now() - 3600000).toISOString(), read: false },
      { id: "n3", teamId: "team-final", type: "meeting", entityId: "m2", title: "新討論提案待審核", body: "吳佳玲提出「確認報告架構與章節」", createdAt: new Date(Date.now() - 7200000).toISOString(), read: true }
    ],
    preferences: { "u-lin": { emailEnabled: true, pushEnabled: true }, "u-chen": { emailEnabled: true, pushEnabled: true }, "u-wu": { emailEnabled: true, pushEnabled: true }, "u-huang": { emailEnabled: true, pushEnabled: true } },
    activeView: "home"
  });
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || makeSeed(); } catch { state = makeSeed(); }
  if (state.preferences && typeof state.preferences.emailEnabled === "boolean") {
    const oldPreference = state.preferences;
    state.preferences = Object.fromEntries(state.users.map(user => [user.uid, { ...oldPreference }]));
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const wait = (value) => new Promise(resolve => setTimeout(() => resolve(value), 160));
  const api = {
    get state() { return state; },
    get currentUser() { return state.users.find(u => u.uid === state.currentUid); },
    get currentTeam() { return state.teams.find(t => t.id === state.currentTeamId); },
    get currentPreferences() { return state.preferences[state.currentUid] || { emailEnabled: true, pushEnabled: true }; },
    async snapshot() { return wait(state); },
    async signIn(uid) { state.signedIn = true; state.currentUid = uid; save(); return wait(api.currentUser); },
    async signOut() { state.signedIn = false; save(); return wait(true); },
    async setView(view) { state.activeView = view; save(); return wait(view); },
    async setTeam(id) { if (state.teams.some(t => t.id === id)) state.currentTeamId = id; save(); return wait(api.currentTeam); },
    async createTask(input) { const item = { ...input, id: crypto.randomUUID(), teamId: state.currentTeamId, status: input.status || "todo", createdByUid: state.currentUid, createdAt: new Date().toISOString() }; state.tasks.unshift(item); save(); return wait(item); },
    async updateTask(id, patch) { const item = state.tasks.find(t => t.id === id); if (item) Object.assign(item, patch, { updatedAt: new Date().toISOString() }); save(); return wait(item); },
    async createMeeting(input) { const item = { ...input, id: crypto.randomUUID(), teamId: state.currentTeamId, status: "pending_approval", proposedByUid: state.currentUid, createdAt: new Date().toISOString(), responses: {} }; state.meetings.unshift(item); save(); return wait(item); },
    async updateMeeting(id, patch) { const item = state.meetings.find(m => m.id === id); if (item) { Object.assign(item, patch, { updatedAt: new Date().toISOString() }); if (patch.status === "published") item.responses = Object.fromEntries(api.currentTeam.members.map(uid => [uid, item.responses?.[uid] || { receiptStatus: "pending", attendanceStatus: "pending" }])); } save(); return wait(item); },
    async respond(meetingId, patch) { const meeting = state.meetings.find(m => m.id === meetingId); if (!meeting) return; const old = meeting.responses[state.currentUid] || { receiptStatus: "pending", attendanceStatus: "pending" }; Object.assign(old, patch); meeting.responses[state.currentUid] = old; save(); return wait(old); },
    async addNotification(input) { state.notifications.unshift({ ...input, id: crypto.randomUUID(), teamId: state.currentTeamId, createdAt: new Date().toISOString(), read: false }); save(); },
    async markRead(id) { const item = state.notifications.find(n => n.id === id); if (item) item.read = true; save(); },
    async setPreference(key, value) { state.preferences[state.currentUid] ||= { emailEnabled: true, pushEnabled: true }; state.preferences[state.currentUid][key] = value; save(); },
    async rotateInvite() { if (api.currentTeam) api.currentTeam.inviteCode = `YJQ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`; save(); return wait(api.currentTeam.inviteCode); },
    async createTeam(name) { const id = crypto.randomUUID(); const team = { id, name, inviteCode: `YJQ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, createdAt: new Date().toISOString(), members: [state.currentUid] }; state.teams.push(team); state.currentTeamId = id; save(); return wait(team); },
    async joinTeam(code) { const team = state.teams.find(t => t.inviteCode.toLowerCase() === code.trim().toLowerCase()); if (!team) throw new Error("找不到有效邀請碼"); if (!team.members.includes(state.currentUid)) team.members.push(state.currentUid); save(); return wait(team); },
    async reset() { state = makeSeed(); save(); return wait(state); }
  };
  window.DemoData = api;
})();
