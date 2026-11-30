// frontend/firebaseConfig.ts
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// const firebaseConfig = {
//   apiKey: "AIzaSyCn_tHaQyoc-9DLXW8F0P73rfhhxrD9DRg",
//   authDomain: "tamil-flim-sweden.firebaseapp.com",
//   projectId: "tamil-flim-sweden",
//   storageBucket: "tamil-flim-sweden.appspot.com",
//   messagingSenderId: "353585396324",
//   appId: "1:353585396324:web:35ba963fd06d449de0fd71",
//   measurementId: "G-N5G62FL5BT"
// };


const firebaseConfig = {
  apiKey: "AIzaSyDS5eaffH1X94dekQ8dkcAAC3dTV90xfq0",
  authDomain: "tamil-film-swden.firebaseapp.com",
  projectId: "tamil-film-swden",
  storageBucket: "tamil-film-swden.firebasestorage.app",
  messagingSenderId: "285967594534",
  appId: "1:285967594534:web:0771ed58f1480943baa2e7",
  measurementId: "G-1WSHLLK0XP"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
