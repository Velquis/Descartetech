import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, useFonts,
} from '@expo-google-fonts/inter';
import AuthScreen from './src/screens/AuthScreen';
import NewPasswordScreen from './src/screens/NewPasswordScreen';
import ClientApp from './src/screens/client/ClientApp';
import CoopApp from './src/screens/coop/CoopApp';
import PartnerApp from './src/screens/partner/PartnerApp';
import { resetPassword, setAuthToken, setSessionUser } from './src/services/api';
import { initStore } from './src/services/store';
import { clearSession, loadSession, saveSession } from './src/services/session';
import { C } from './src/theme';
import { AppUser, Role } from './src/types';

type PasswordResetLink = { token: string; role: Role; email?: string };

function parsePasswordResetLink(url: string): PasswordResetLink | null {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\\/+$/, '');
    const isResetPath =
      parsed.hostname === 'reset-password' ||
      path === '/reset-password' ||
      path.endsWith('/--/reset-password');

    const token = parsed.searchParams.get('token');
    const role = parsed.searchParams.get('role');
    const email = parsed.searchParams.get('email') || undefined;

    if (!isResetPath || !token || (role !== 'client' && role !== 'coop' && role !== 'partner')) {
      return null;
    }

    return { token, role, email };
  } catch {
    return null;
  }
}

export default function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  const [user, setUser] = useState<AppUser | null>(null);
  const [token, setToken] = useState<string | undefined>();
  const [ready, setReady] = useState(false);
  const [passwordResetLink, setPasswordResetLink] = useState<PasswordResetLink | null>(null);

  useEffect(() => {
    initStore().then(loadSession).then((s) => {
      if (s) {
        setSessionUser(s.user.email);
        setAuthToken(s.token);
        setToken(s.token);
        setUser(s.user);
      }
      setReady(true);
    });
  }, []);

  useEffect(() => {
    let active = true;
    const handleUrl = (url: string | null) => {
      if (!url || !active) return;
      const resetLink = parsePasswordResetLink(url);
      if (resetLink) setPasswordResetLink(resetLink);
    };

    Linking.getInitialURL().then(handleUrl).catch((error) => {
      console.warn('Não foi possível ler o link inicial:', error);
    });

    const subscription = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  async function handleLogin(u: AppUser, t?: string) {
    setSessionUser(u.email);
    setAuthToken(t);
    setToken(t);
    setUser(u);
    await saveSession({ user: u, token: t });
  }

  async function handleUserChange(u: AppUser) {
    setSessionUser(u.email);
    setUser(u);
    await saveSession({ user: u, token });
  }

  async function handleLogout() {
    setSessionUser(undefined);
    setAuthToken(undefined);
    setToken(undefined);
    setUser(null);
    await clearSession();
  }

  async function handlePasswordReset(newPassword: string) {
    if (!passwordResetLink) return;
    const result = await resetPassword({
      token: passwordResetLink.token,
      role: passwordResetLink.role,
      password: newPassword,
    });

    if (!result.ok) throw new Error(result.message);

    setPasswordResetLink(null);
    if (user) await handleLogout();
    Alert.alert('Senha alterada', 'Sua senha foi redefinida. Entre novamente com a nova senha.');
  }

  if (!fontsLoaded || !ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.BG }}>
        <ActivityIndicator color={C.G} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: C.BG }}>
        {passwordResetLink ? (
          <NewPasswordScreen
            email={passwordResetLink.email}
            onBack={() => setPasswordResetLink(null)}
            onSubmit={handlePasswordReset}
          />
        ) : !user ? (
          <AuthScreen onLogin={handleLogin} />
        ) : user.role === 'client' ? (
          <ClientApp user={user} onLogout={handleLogout} onUserChange={handleUserChange} />
        ) : user.role === 'coop' ? (
          <CoopApp user={user} onLogout={handleLogout} />
        ) : (
          <PartnerApp user={user} onLogout={handleLogout} />
        )}
      </View>
    </SafeAreaProvider>
  );
}
