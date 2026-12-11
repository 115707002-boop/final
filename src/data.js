/* Firestore data adapter for the existing TEAMSPACE groups collection. */
(() => {
  const state = {
    signedIn: false,
    loading: false,
    error: "",
    currentUid: null,
    currentTeamId: null,
    activeView: "home",
    authUser: null,
    users: [],
    teams: [],
    tasks: [],
    meetings: [],
    notifications: [],
    preferences: { emailEnabled: true, pushEnabled: true }
  };
  const listeners = [];
  const watchers = new Map();
  let stopAuthSession = null;
  const profile = () => state.authUser ? {
    uid: state.authUser.uid,
    name: state.authUser.displayName || state.authUser.email?.split("@")[0] || "Google 使用者",
    email: state.authUser.email || "",
    initials: Array.from((state.authUser.displayName || state.authUser.email || "G").trim())[0] || "G",
    photoURL: state.authUser.photoURL || ""
  } : null;
  const emit = () => window.dispatchEvent(new CustomEvent("data-changed"));
  const db = () => {
    if (!window.FirebaseServices?.db) throw new Error("Firestore 尚未載入，請重新整理頁面。");
    return window.FirebaseServices.db;
  };
  const userKey = suffix => `yjq:${state.currentUid}:${suffix}`;
  const readLocal = (suffix, fallback) => {
    try { return JSON.parse(localStorage.getItem(userKey(suffix))) ?? fallback; }
    catch { return fallback; }
  };
  const writeLocal = (suffix, value) => localStorage.setItem(userKey(suffix), JSON.stringify(value));
  const timestamp = () => new Date().toISOString();
  const randomCode = () => `YJQ-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  const roleName = value => value === "owner" || value === "leader" ? "leader" : "member";
  const normalizeTask = (doc, teamId) => {
    const raw = doc.data();
    const dueAt = raw.dueAt || raw.dueDate || "";
    return {
      ...raw,
      id: doc.id,
      teamId,
      dueAt: typeof dueAt?.toDate === "function" ? dueAt.toDate().toISOString() : dueAt,
      status: raw.status === "open" ? "todo" : raw.status,
      createdByUid: raw.createdByUid || raw.createdBy || ""
    };
  };
  const memberUser = (doc, teamId) => {
    const item = doc.data();
    const name = item.displayName || item.name || item.email?.split("@")[0] || "Google 使用者";
    return {
      uid: doc.id,
      name,
      email: item.email || "",
      initials: Array.from(name.trim())[0] || "G",
      photoURL: item.photoURL || "",
      role: roleName(item.role),
      teamId
    };
  };
  const updateActiveUser = () => {
    const active = state.teams.find(team => team.id === state.currentTeamId);
    const member = state.users.find(user => user.uid === state.currentUid && user.teamId === active?.id);
    state.currentUser = { ...(profile() || {}), ...(member || {}), uid: state.currentUid, role: member?.role || "member" };
  };
  const stopWatchers = () => {
    for (const stop of watchers.values()) stop();
    watchers.clear();
  };
  const getActiveTeam = () => state.teams.find(team => team.id === state.currentTeamId) || null;
  const watchTeam = async groupId => {
    const firestore = db();
    const groupRef = firestore.collection("groups").doc(groupId);
    const [groupSnap, memberSnap, taskSnap] = await Promise.all([
      groupRef.get(), groupRef.collection("members").get(), groupRef.collection("tasks").get()
    ]);
    if (!groupSnap.exists) return;
    const group = groupSnap.data();
    const members = memberSnap.docs.map(doc => memberUser(doc, groupId));
    const ownMember = members.find(member => member.uid === state.currentUid);
    if (!ownMember) return;
    const team = {
      id: groupId,
      name: group.name || "未命名團隊",
      ownerUid: group.ownerUid || "",
      inviteCode: group.inviteCode || "",
      createdAt: group.createdAt || "",
      role: ownMember.role,
      members: members.map(member => member.uid)
    };
    state.teams = [...state.teams.filter(item => item.id !== groupId), team];
    state.users = [...state.users.filter(user => user.teamId !== groupId), ...members];
    state.tasks = [...state.tasks.filter(task => task.teamId !== groupId), ...taskSnap.docs.map(doc => normalizeTask(doc, groupId))];
    if (!state.currentTeamId || !state.teams.some(item => item.id === state.currentTeamId)) state.currentTeamId = groupId;
    updateActiveUser();
    emit();

    const stopGroup = groupRef.onSnapshot(snapshot => {
      if (!snapshot.exists) {
        state.teams = state.teams.filter(item => item.id !== groupId);
        state.tasks = state.tasks.filter(task => task.teamId !== groupId);
        emit();
        return;
      }
      const value = snapshot.data();
      const current = state.teams.find(item => item.id === groupId);
      if (current) Object.assign(current, { name: value.name || current.name, inviteCode: value.inviteCode || "" });
      emit();
    }, error => setError(error));
    const stopMembers = groupRef.collection("members").onSnapshot(snapshot => {
      const membersNow = snapshot.docs.map(doc => memberUser(doc, groupId));
      state.users = [...state.users.filter(user => user.teamId !== groupId), ...membersNow];
      const current = state.teams.find(item => item.id === groupId);
      if (current) current.members = membersNow.map(member => member.uid);
      updateActiveUser();
      emit();
    }, error => setError(error));
    const stopTasks = groupRef.collection("tasks").onSnapshot(snapshot => {
      state.tasks = [...state.tasks.filter(task => task.teamId !== groupId), ...snapshot.docs.map(doc => normalizeTask(doc, groupId))];
      emit();
    }, error => setError(error));
    watchers.set(groupId, () => { stopGroup(); stopMembers(); stopTasks(); });
  };
  const setError = error => {
    state.loading = false;
    const code = error?.code || "";
    state.error = code === "permission-denied"
      ? "Firestore 權限規則拒絕存取。請確認 TEAMSPACE 的 Firestore 規則已部署。"
      : error?.message || "連線 Firestore 時發生錯誤。";
    emit();
  };
  const loadGroups = async () => {
    const index = await db().collection("users").doc(state.currentUid).collection("groups").get();
    const ids = [...new Set(index.docs.map(doc => doc.data().groupId || doc.data().teamId || doc.id))];
    await Promise.all(ids.map(watchTeam));
    state.currentTeamId = readLocal("active-team", state.teams[0]?.id) || state.teams[0]?.id || null;
    if (!state.teams.some(team => team.id === state.currentTeamId)) state.currentTeamId = state.teams[0]?.id || null;
    state.activeView = readLocal("active-view", "home");
    state.preferences = readLocal("preferences", { emailEnabled: true, pushEnabled: true });
    state.meetings = readLocal("meetings", []);
    state.notifications = readLocal("notifications", []);
    state.loading = false;
    updateActiveUser();
    emit();
  };
  const api = {
    state,
    get currentUser() { updateActiveUser(); return state.currentUser || profile(); },
    get currentTeam() { return getActiveTeam(); },
    get currentPreferences() { return state.preferences; },
    async snapshot() { return state; },
    async setAuthenticatedUser(authProfile) {
      if (stopAuthSession) stopAuthSession();
      stopWatchers();
      state.signedIn = true;
      state.loading = true;
      state.error = "";
      state.authUser = authProfile;
      state.currentUid = authProfile.uid;
      state.teams = [];
      state.users = [];
      state.tasks = [];
      state.meetings = [];
      state.notifications = [];
      state.currentTeamId = null;
      updateActiveUser();
      emit();
      const userDoc = db().collection("users").doc(authProfile.uid);
      await userDoc.set({ displayName: authProfile.displayName || "", email: authProfile.email || "", photoURL: authProfile.photoURL || "", updatedAt: timestamp() }, { merge: true });
      await loadGroups();
      return state.currentUser;
    },
    async clearAuthenticatedUser() {
      if (stopAuthSession) stopAuthSession();
      stopWatchers();
      state.signedIn = false;
      state.loading = false;
      state.error = "";
      state.authUser = null;
      state.currentUid = null;
      state.currentTeamId = null;
      state.currentUser = null;
      state.users = [];
      state.teams = [];
      state.tasks = [];
      state.meetings = [];
      state.notifications = [];
      emit();
      return true;
    },
    async setView(view) { state.activeView = view; writeLocal("active-view", view); return view; },
    async setTeam(id) {
      if (!state.teams.some(team => team.id === id)) throw new Error("你目前不是這個團隊的成員。");
      state.currentTeamId = id;
      writeLocal("active-team", id);
      updateActiveUser();
      return getActiveTeam();
    },
    async createTeam(name) {
      const cleanName = String(name || "").trim();
      if (!cleanName) throw new Error("請輸入團隊名稱。");
      const firestore = db();
      const groupRef = firestore.collection("groups").doc();
      const code = randomCode();
      const now = timestamp();
      const batch = firestore.batch();
      batch.set(groupRef, { name: cleanName, ownerUid: state.currentUid, inviteCode: code, createdAt: now, updatedAt: now });
      batch.set(groupRef.collection("members").doc(state.currentUid), {
        uid: state.currentUid, displayName: api.currentUser.name, email: api.currentUser.email,
        photoURL: api.currentUser.photoURL || "", role: "owner", joinedAt: now
      });
      batch.set(firestore.collection("inviteCodes").doc(code), { groupId: groupRef.id, active: true, createdAt: now });
      batch.set(firestore.collection("users").doc(state.currentUid).collection("groups").doc(groupRef.id), {
        groupId: groupRef.id, name: cleanName, role: "owner", joinedAt: now
      });
      await batch.commit();
      await watchTeam(groupRef.id);
      state.currentTeamId = groupRef.id;
      writeLocal("active-team", groupRef.id);
      updateActiveUser();
      emit();
      return getActiveTeam();
    },
    async joinTeam(inputCode) {
      const code = String(inputCode || "").trim().toUpperCase();
      if (!code) throw new Error("請輸入邀請碼。");
      const firestore = db();
      const inviteSnap = await firestore.collection("inviteCodes").doc(code).get();
      if (!inviteSnap.exists) throw new Error("找不到有效邀請碼。");
      const groupId = inviteSnap.data().groupId;
      const groupRef = firestore.collection("groups").doc(groupId);
      const memberSnap = await groupRef.collection("members").doc(state.currentUid).get();
      if (inviteSnap.data().active === false) throw new Error("這組邀請碼已失效，請向組長索取新碼。");
      if (!memberSnap.exists) {
        const user = api.currentUser;
        const now = timestamp();
        const batch = firestore.batch();
        batch.set(groupRef.collection("members").doc(state.currentUid), {
          uid: state.currentUid, displayName: user.name, email: user.email, photoURL: user.photoURL || "",
          role: "member", joinCode: code, joinedAt: now
        });
        batch.set(firestore.collection("users").doc(state.currentUid).collection("groups").doc(groupId), {
          groupId, role: "member", joinedAt: now
        });
        await batch.commit();
      }
      if (!watchers.has(groupId)) await watchTeam(groupId);
      state.currentTeamId = groupId;
      writeLocal("active-team", groupId);
      updateActiveUser();
      emit();
      return getActiveTeam();
    },
    async updateTeamName(name) {
      const team = getActiveTeam();
      if (!team || team.role !== "leader") throw new Error("只有組長可以修改團隊名稱。");
      const cleanName = String(name || "").trim();
      if (!cleanName) throw new Error("團隊名稱不可空白。");
      await db().collection("groups").doc(team.id).update({ name: cleanName, updatedAt: timestamp() });
    },
    async createTask(input) {
      const team = getActiveTeam();
      if (!team) throw new Error("請先建立或加入團隊。");
      if (!team.members.includes(input.assigneeUid)) throw new Error("負責人必須是目前團隊成員。");
      const dueAt = new Date(input.dueAt);
      if (!input.title?.trim() || Number.isNaN(dueAt.getTime())) throw new Error("請輸入任務名稱與有效期限。");
      const assignee = state.users.find(user => user.uid === input.assigneeUid && user.teamId === team.id);
      const now = timestamp();
      const task = {
        title: input.title.trim(), description: input.description || "", category: input.category || "一般",
        dueAt: dueAt.toISOString(), dueDate: dueAt.toISOString(), assigneeUid: input.assigneeUid,
        assigneeName: assignee?.name || "Google 使用者", status: input.status || "todo",
        createdBy: state.currentUid, createdByUid: state.currentUid, createdAt: now, updatedAt: now
      };
      const ref = await db().collection("groups").doc(team.id).collection("tasks").add(task);
      return { ...task, id: ref.id, teamId: team.id };
    },
    async updateTask(id, patch) {
      const old = state.tasks.find(task => task.id === id && task.teamId === state.currentTeamId);
      if (!old) throw new Error("找不到這項任務。");
      const team = getActiveTeam();
      if (patch.assigneeUid && !team.members.includes(patch.assigneeUid)) throw new Error("負責人必須是目前團隊成員。");
      const next = { ...patch, updatedAt: timestamp() };
      if (patch.dueAt) next.dueDate = new Date(patch.dueAt).toISOString();
      if (patch.assigneeUid) next.assigneeName = state.users.find(user => user.uid === patch.assigneeUid && user.teamId === team.id)?.name || "Google 使用者";
      if (patch.status) next.completedAt = patch.status === "done" ? timestamp() : null;
      await db().collection("groups").doc(team.id).collection("tasks").doc(id).update(next);
    },
    async deleteTask(id) {
      const old = state.tasks.find(task => task.id === id && task.teamId === state.currentTeamId);
      if (!old) throw new Error("找不到這項任務。");
      if (getActiveTeam()?.role !== "leader" && old.createdByUid !== state.currentUid) throw new Error("只有組長或建立者可以刪除這項任務。");
      await db().collection("groups").doc(state.currentTeamId).collection("tasks").doc(id).delete();
    },
    async rotateInvite() {
      const team = getActiveTeam();
      if (!team || team.role !== "leader") throw new Error("只有組長可以管理邀請碼。");
      const firestore = db();
      const code = randomCode();
      const now = timestamp();
      const batch = firestore.batch();
      batch.update(firestore.collection("groups").doc(team.id), { inviteCode: code, updatedAt: now });
      batch.update(firestore.collection("inviteCodes").doc(team.inviteCode), { active: false, revokedAt: now });
      batch.set(firestore.collection("inviteCodes").doc(code), { groupId: team.id, active: true, createdAt: now });
      await batch.commit();
      return code;
    },
    async createMeeting(input) {
      const item = { ...input, id: crypto.randomUUID(), teamId: state.currentTeamId, status: "pending_approval", proposedByUid: state.currentUid, createdAt: timestamp(), responses: {} };
      state.meetings.unshift(item); writeLocal("meetings", state.meetings); return item;
    },
    async updateMeeting(id, patch) {
      const item = state.meetings.find(meeting => meeting.id === id);
      if (!item) throw new Error("找不到討論安排。");
      Object.assign(item, patch, { updatedAt: timestamp() });
      if (patch.status === "published") item.responses = Object.fromEntries((getActiveTeam()?.members || []).map(uid => [uid, item.responses?.[uid] || { receiptStatus: "pending", attendanceStatus: "pending" }]));
      writeLocal("meetings", state.meetings); return item;
    },
    async respond(meetingId, patch) {
      const meeting = state.meetings.find(item => item.id === meetingId);
      if (!meeting) return null;
      const old = meeting.responses[state.currentUid] || { receiptStatus: "pending", attendanceStatus: "pending" };
      Object.assign(old, patch); meeting.responses[state.currentUid] = old; writeLocal("meetings", state.meetings); return old;
    },
    async addNotification(input) {
      state.notifications.unshift({ ...input, id: crypto.randomUUID(), teamId: state.currentTeamId, createdAt: timestamp(), read: false });
      writeLocal("notifications", state.notifications);
    },
    async markRead(id) {
      const item = state.notifications.find(notification => notification.id === id);
      if (item) item.read = true;
      writeLocal("notifications", state.notifications);
    },
    async setPreference(key, value) {
      state.preferences[key] = value;
      writeLocal("preferences", state.preferences);
    }
  };
  window.DemoData = api;
})();
