import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import {
  getFirestore, collection, addDoc, query,
  where, orderBy, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// CONFIG FIREBASE
const firebaseConfig = {
  apiKey: "SUA_KEY",
  authDomain: "SEU_DOMINIO",
  projectId: "SEU_PROJETO"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let user = null;
let currentChat = null;

// LOGIN
window.login = async () => {
  const email = emailInput.value;
  const pass = password.value;

  await signInWithEmailAndPassword(auth, email, pass);
};

// CADASTRO
window.register = async () => {
  const email = emailInput.value;
  const pass = password.value;

  await createUserWithEmailAndPassword(auth, email, pass);
};

// LOGOUT
window.logout = () => signOut(auth);

// MONITOR LOGIN
onAuthStateChanged(auth, (u) => {
  if (u) {
    user = u;
    userEmail.innerText = u.email;

    authScreen.style.display = "none";
    app.style.display = "flex";
  } else {
    authScreen.style.display = "flex";
    app.style.display = "none";
  }
});

// CRIAR CHAT
window.startChat = () => {
  const other = newChatUser.value;
  if (!other) return;

  currentChat = [user.email, other].sort().join("_");

  loadMessages();
};

// ENVIAR
window.sendMessage = async () => {
  if (!msgInput.value || !currentChat) return;

  await addDoc(collection(db, "messages"), {
    chat: currentChat,
    user: user.email,
    text: msgInput.value,
    time: Date.now()
  });

  msgInput.value = "";
};

// CARREGAR
function loadMessages() {
  const q = query(
    collection(db, "messages"),
    where("chat", "==", currentChat),
    orderBy("time")
  );

  onSnapshot(q, (snapshot) => {
    messages.innerHTML = "";

    snapshot.forEach(doc => {
      const msg = doc.data();

      const div = document.createElement("div");
      div.className = msg.user === user.email ? "me" : "other";

      div.innerHTML = `<div class="bubble">${msg.text}</div>`;
      messages.appendChild(div);
    });

    messages.scrollTop = messages.scrollHeight;
  });

  chatHeader.innerText = currentChat;
}
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

import {
  getFirestore, collection, addDoc, query,
  where, orderBy, onSnapshot, updateDoc, doc, setDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

import {
  getStorage, ref, uploadBytes, getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// CONFIG
const firebaseConfig = {
  apiKey: "SUA_KEY",
  authDomain: "SEU_DOMINIO",
  projectId: "SEU_PROJETO",
  storageBucket: "SEU_BUCKET"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

let user = null;
let currentChat = null;

// LOGIN
window.login = async () => {
  await signInWithEmailAndPassword(auth, email.value, password.value);
};

// CADASTRO
window.register = async () => {
  await createUserWithEmailAndPassword(auth, email.value, password.value);
};

// LOGOUT
window.logout = () => signOut(auth);

// ESTADO
onAuthStateChanged(auth, async (u) => {
  if (u) {
    user = u;
    userEmail.innerText = u.email;

    await setDoc(doc(db, "users", u.uid), {
      email: u.email,
      online: true
    });

    authScreen.style.display = "none";
    app.style.display = "flex";
  }
});

// INICIAR CHAT
window.startChat = () => {
  const other = newChatUser.value;
  if (!other) return;

  currentChat = [user.email, other].sort().join("_");
  loadMessages();
};

// ENVIAR TEXTO
window.sendMessage = async () => {
  if (!msgInput.value) return;

  await addDoc(collection(db, "messages"), {
    chat: currentChat,
    user: user.email,
    text: msgInput.value,
    seen: false,
    time: Date.now()
  });

  msgInput.value = "";
};

// ENVIAR IMAGEM
window.sendImage = async () => {
  const file = imgInput.files[0];
  if (!file) return;

  const storageRef = ref(storage, "images/" + Date.now());
  await uploadBytes(storageRef, file);

  const url = await getDownloadURL(storageRef);

  await addDoc(collection(db, "messages"), {
    chat: currentChat,
    user: user.email,
    image: url,
    seen: false,
    time: Date.now()
  });
};

// DIGITANDO
window.typing = async () => {
  await setDoc(doc(db, "typing", currentChat), {
    user: user.email
  });
};

// CARREGAR
function loadMessages() {
  const q = query(
    collection(db, "messages"),
    where("chat", "==", currentChat),
    orderBy("time")
  );

  onSnapshot(q, snapshot => {
    messages.innerHTML = "";

    snapshot.forEach(async d => {
      const msg = d.data();

      const div = document.createElement("div");
      div.className = msg.user === user.email ? "me" : "other";

      if (msg.text) {
        div.innerHTML = `<div class="bubble">${msg.text}</div>`;
      }

      if (msg.image) {
        div.innerHTML = `<img src="${msg.image}" class="imgMsg">`;
      }

      // marcar como visto
      if (msg.user !== user.email && !msg.seen) {
        await updateDoc(doc(db, "messages", d.id), { seen: true });
      }

      messages.appendChild(div);
    });

    messages.scrollTop = messages.scrollHeight;
  });

  // typing listener
  onSnapshot(doc(db, "typing", currentChat), (docSnap) => {
    if (docSnap.exists()) {
      typing.innerText = docSnap.data().user + " digitando...";
    }
  });
}