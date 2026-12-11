(() => {
  const firebaseConfig = {
    apiKey: "AIzaSyD4grzv7W8ShU7qpmjOYIcY4fSlN418RZU",
    authDomain: "teamspace-188d5.firebaseapp.com",
    projectId: "teamspace-188d5",
    appId: "1:284071054643:web:e54940f3fdd09c5597c246"
  };

  try {
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const db = firebase.firestore();
    const googleProvider = new firebase.auth.GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: "select_account" });
    const persistenceReady = auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(error => {
      window.dispatchEvent(new CustomEvent("firebase-auth-error", { detail: error }));
      return false;
    });

    window.FirebaseAuth = {
      signIn: async () => { if (await persistenceReady === false) throw new Error("無法保存登入狀態，請檢查瀏覽器設定。"); return auth.signInWithPopup(googleProvider); },
      signOut: () => auth.signOut()
    };
    window.FirebaseServices = { auth, db };

    auth.onAuthStateChanged(user => {
      const profile = user ? {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL
      } : null;
      window.dispatchEvent(new CustomEvent("firebase-auth-state", { detail: profile }));
    }, error => {
      window.dispatchEvent(new CustomEvent("firebase-auth-error", { detail: error }));
    });
  } catch (error) {
    window.dispatchEvent(new CustomEvent("firebase-auth-error", { detail: error }));
  }
})();
