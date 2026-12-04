// ==========================================================================
// MÓDULO DE AUTENTICAÇÃO E CONTROLE DE ACESSO (FIREBASE AUTH + MODO DEMO)
// ==========================================================================

import {
  auth,
  isFirebaseConfigured,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "./firebase-config.js";

let currentUser = null;
let demoModeActive = false;
let authChangeCallbacks = [];
let loginCallbackRef = null;
let logoutCallbackRef = null;

const DEMO_USER = {
  uid: "demo-user",
  email: "demo@edutrack.app",
  displayName: "Modo Demonstração",
  isDemo: true
};

/**
 * Indica se a aplicação está rodando em modo demonstração
 */
export function isDemoMode() {
  return demoModeActive;
}

/**
 * Registra um callback para ser executado quando o estado de auth mudar
 */
export function onAuthStatusChange(callback) {
  authChangeCallbacks.push(callback);
}

/**
 * Retorna o usuário logado atualmente
 */
export function getCurrentUser() {
  return currentUser;
}

/**
 * Alterna a visibilidade das telas conforme estado autenticado
 */
function applyAuthUI(user) {
  const loginSection = document.getElementById("login-section");
  const appSection = document.getElementById("app-section");
  const userEmailDisplay = document.getElementById("admin-user-email");
  const demoBanner = document.getElementById("demo-mode-banner");

  if (user) {
    if (loginSection) loginSection.style.display = "none";
    if (appSection) appSection.style.display = "flex";
    if (userEmailDisplay) userEmailDisplay.textContent = getUserFormattedName(user);
    if (demoBanner) demoBanner.style.display = user.isDemo ? "flex" : "none";
  } else {
    if (loginSection) loginSection.style.display = "flex";
    if (appSection) appSection.style.display = "none";
    if (userEmailDisplay) userEmailDisplay.textContent = "";
    if (demoBanner) demoBanner.style.display = "none";
  }
}

/**
 * Inicia a sessão interativa em Modo Demonstração (sem exigir Firebase)
 */
export function loginDemo() {
  demoModeActive = true;
  currentUser = DEMO_USER;
  applyAuthUI(currentUser);

  authChangeCallbacks.forEach((cb) => cb(currentUser));
  if (typeof loginCallbackRef === "function") loginCallbackRef(currentUser);
  return currentUser;
}

/**
 * Realiza o login com e-mail e senha (Firebase Auth)
 */
export async function loginAdmin(email, password) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      "Firebase não configurado no .env. Para testar agora sem configuração, clique em \"Explorar Modo Demonstração\" abaixo."
    );
  }

  const cleanEmail = (email || "").trim().toLowerCase();
  const cleanPassword = (password || "").trim();

  if (!cleanEmail || !cleanPassword) {
    throw new Error("Por favor, preencha o e-mail e a senha.");
  }

  try {
    demoModeActive = false;
    const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
    return userCredential.user;
  } catch (error) {
    console.error("Erro no login Firebase Auth:", error.code, error.message);
    let message = "Falha ao realizar login.";

    switch (error.code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        message = "E-mail ou senha incorretos. Verifique se o e-mail foi cadastrado na aba Authentication > Users do Firebase.";
        break;
      case "auth/invalid-email":
        message = "O formato do e-mail informado é inválido.";
        break;
      case "auth/user-disabled":
        message = "Esta conta de administrador foi desativada no Firebase.";
        break;
      case "auth/too-many-requests":
        message = "Muitas tentativas malsucedidas. Aguarde alguns instantes antes de tentar novamente.";
        break;
      case "auth/network-request-failed":
        message = "Falha de conexão com os servidores do Firebase. Verifique sua conexão com a internet.";
        break;
      default:
        message = error.message || "Erro ao autenticar no sistema.";
    }
    throw new Error(message);
  }
}

/**
 * Realiza o logout do sistema (Firebase Auth ou Modo Demo)
 */
export async function logoutAdmin() {
  if (demoModeActive) {
    demoModeActive = false;
    currentUser = null;
    applyAuthUI(null);
    authChangeCallbacks.forEach((cb) => cb(null));
    if (typeof logoutCallbackRef === "function") logoutCallbackRef();
    return;
  }

  if (!auth) return;
  try {
    await signOut(auth);
    currentUser = null;
  } catch (error) {
    console.error("Erro ao deslogar:", error);
    throw error;
  }
}

/**
 * Retorna o nome formatado do usuário logado
 */
export function getUserFormattedName(user) {
  if (!user) return "";
  if (user.displayName && user.displayName.trim()) {
    return user.displayName.trim();
  }
  if (user.email) {
    const username = user.email.split("@")[0] || "";
    const formatted = username
      .replace(/[._\-+]/g, " ")
      .split(" ")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");
    return formatted || user.email;
  }
  return "Administrador";
}

/**
 * Inicializa os ouvintes de autenticação e alterna as telas
 */
export function initAuth(onUserLoggedIn, onUserLoggedOut) {
  loginCallbackRef = onUserLoggedIn;
  logoutCallbackRef = onUserLoggedOut;

  const loginInfoBox = document.getElementById("login-demo-hint");

  if (!isFirebaseConfigured || !auth) {
    applyAuthUI(null);
    if (loginInfoBox) {
      loginInfoBox.style.display = "block";
    }
    return;
  }

  onAuthStateChanged(auth, (user) => {
    if (demoModeActive) return;

    currentUser = user;
    applyAuthUI(user);

    if (user) {
      authChangeCallbacks.forEach((cb) => cb(user));
      if (typeof onUserLoggedIn === "function") onUserLoggedIn(user);
    } else {
      authChangeCallbacks.forEach((cb) => cb(null));
      if (typeof onUserLoggedOut === "function") onUserLoggedOut();
    }
  });
}
