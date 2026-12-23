import {
  initializeAuth,
  inMemoryPersistence,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { deleteApp, initializeApp } from 'firebase/app';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, firebaseConfig } from './config.js';
import { resetStoreOnSignOut, setState } from '../state/store.js';
import { startRealtimeSubscriptions, stopRealtimeSubscriptions } from './realtime.js';

export function initAuthObserver() {
  return onAuthStateChanged(auth, async (user) => {
    stopRealtimeSubscriptions();
    if (!user) {
      resetStoreOnSignOut();
      return;
    }

    try {
      const profileSnap = await getDoc(doc(db, 'userProfiles', user.uid));
      if (!profileSnap.exists()) {
        await signOut(auth);
        setState({
          authReady: true,
          user: null,
          profile: null
        });
        return;
      }

      const profile = { uid: user.uid, ...profileSnap.data() };
      if (!profile.active) {
        await signOut(auth);
        setState({
          authReady: true,
          user: null,
          profile: null
        });
        return;
      }

      const defaultRoute = profile.role === 'adm_master' ? 'dashboard' : 'ward_hub';
      setState({
        authReady: true,
        user,
        profile,
        route: defaultRoute,
        selectedWardIdForView: profile.wardId || 'enf-01',
        activeTechnician: null,
        techniciansLoaded: false,
        techPromptDismissed: false,
        lastActivityAt: Date.now()
      });

      startRealtimeSubscriptions(profile);
    } catch (err) {
      console.error('Erro ao carregar perfil de acesso:', err);
      setState({ authReady: true, user: null, profile: null });
    }
  });
}

export async function loginWithEmailPassword(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profileSnap = await getDoc(doc(db, 'userProfiles', cred.user.uid));
  if (!profileSnap.exists() || !profileSnap.data().active) {
    await signOut(auth);
    throw new Error('Conta sem perfil institucional ativo no VFAS CONTROL.');
  }
  return { user: cred.user, profile: profileSnap.data() };
}

export async function logoutSession() {
  stopRealtimeSubscriptions();
  await signOut(auth);
  resetStoreOnSignOut();
}

export function mapFirebaseAuthPasswordError(err, isWard = false) {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return isWard
      ? 'A senha atual informada para esta enfermaria está incorreta.'
      : 'A senha atual informada está incorreta.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
  }
  if (code === 'auth/weak-password') {
    return 'A nova senha é muito fraca. Utilize pelo menos 6 caracteres combinando letras e números.';
  }
  if (code === 'auth/password-does-not-meet-requirements') {
    return 'A nova senha não atende aos requisitos de segurança do Firebase (tente combinar letras maiúsculas, minúsculas, número e símbolo).';
  }
  if (code === 'auth/requires-recent-login') {
    return 'Por segurança, saia do sistema, faça login novamente e tente alterar a senha.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Falha de conexão com o Firebase. Verifique sua internet e tente novamente.';
  }
  if (code) {
    return `Não foi possível alterar a senha no Firebase (${code}).`;
  }
  return err?.message || 'Não foi possível alterar a senha.';
}

export async function changeCurrentAccountPassword(currentPassword, newPassword) {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Sessão não autenticada.');
  }
  if (!currentPassword) {
    throw new Error('Informe a senha atual.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('A nova senha deve ter no mínimo 6 caracteres.');
  }
  try {
    const cred = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, cred);
    await updatePassword(user, newPassword);
  } catch (err) {
    throw new Error(mapFirebaseAuthPasswordError(err, false));
  }
}

/**
 * Permite que o ADM MASTER altere a senha de acesso de uma enfermaria específica
 * usando uma instância secundária em memória (sem encerrar a sessão principal).
 */
export async function changeWardAccountPassword({ wardEmail, currentPassword, newPassword }) {
  const email = String(wardEmail || '').trim().toLowerCase();
  if (!email) {
    throw new Error('E-mail institucional da enfermaria não informado.');
  }
  if (!currentPassword) {
    throw new Error('Informe a senha atual do login desta enfermaria.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('A nova senha deve ter no mínimo 6 caracteres.');
  }

  const helperName = `ward-pwd-helper-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const helperApp = initializeApp(firebaseConfig, helperName);
  const helperAuth = initializeAuth(helperApp, { persistence: inMemoryPersistence });

  try {
    const cred = await signInWithEmailAndPassword(helperAuth, email, currentPassword);
    await updatePassword(cred.user, newPassword);
    await signOut(helperAuth).catch(() => {});
  } catch (err) {
    throw new Error(mapFirebaseAuthPasswordError(err, true));
  } finally {
    await deleteApp(helperApp).catch(() => {});
  }
}

