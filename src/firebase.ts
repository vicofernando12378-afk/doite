import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBcRKqlI-2P5rFgk6U9XA0jtLHDarD-M4E",
  authDomain: "tiendas-de-abarrotes-fa992.firebaseapp.com",
  projectId: "tiendas-de-abarrotes-fa992",
  storageBucket: "tiendas-de-abarrotes-fa992.firebasestorage.app",
  messagingSenderId: "322351825041",
  appId: "1:322351825041:web:713a98e3b0254505197f30"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);
