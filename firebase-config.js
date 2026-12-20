/* Projeto Firebase da app Maria Caetana. Estes valores não são secretos:
   só dizem à app a que projeto se ligar. A proteção está nas regras do Firestore. */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCfJbK_PJ2JQpSl2N2_o1y03I2Gqbtxt8Y",
  authDomain: "maria-caetana.firebaseapp.com",
  projectId: "maria-caetana",
  storageBucket: "maria-caetana.firebasestorage.app",
  messagingSenderId: "723767525743",
  appId: "1:723767525743:web:75996247664927c16ee89a"
};
/* Só estes emails conseguem entrar (os mesmos que estão em firestore.rules). */
window.EMAILS_PERMITIDOS = ["ruifariamarques@gmail.com", "anaquintas4@gmail.com"];
