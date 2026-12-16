import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCrxd-Q1SCUWjkaBOfy0GT63ebw1exBXCA",
  authDomain: "pdfwork-ai.firebaseapp.com",
  projectId: "pdfwork-ai",
  storageBucket: "pdfwork-ai.firebasestorage.app",
  messagingSenderId: "64709663215",
  appId: "1:64709663215:web:fe5034b8050908edd9fe1a",
  measurementId: "G-TVX6EH87FJ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;