import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Configuração do aplicativo Firebase SIIME.
const firebaseConfig = {
  apiKey: "AIzaSyCWfAm-seZXeuuHKZbCaM4HyFTGYhzw3KU",
  authDomain: "ufersa-siime.firebaseapp.com",
  projectId: "ufersa-siime",
  storageBucket: "ufersa-siime.firebasestorage.app",
  messagingSenderId: "1063629741732",
  appId: "1:3629741732:web:b7ec4326885f2d902ed031"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
