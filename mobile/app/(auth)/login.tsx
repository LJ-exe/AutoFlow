import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform,
  TouchableOpacity, Image, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { Spacing, Radius } from '../../constants/Layout';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loginError, setLoginError] = useState<string | null>(null);

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'Email requis';
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Email invalide';
    if (!password) e.password = 'Mot de passe requis';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    setLoginError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      // Navigation handled by _layout.tsx
    } catch (err: unknown) {
      const message = err instanceof TypeError
        ? 'Impossible de joindre le serveur. Vérifiez que l’API est lancée et que son URL est correcte.'
        : err instanceof Error ? err.message : 'Erreur de connexion';
      if (Platform.OS === 'web') setLoginError(message);
      else Alert.alert('Connexion échouée', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <Text style={styles.logoText}>AF</Text>
          </View>
          <Text style={styles.appName}>AutoFlow ERP</Text>
          <Text style={styles.tagline}>Gestion intelligente de votre garage</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.formTitle}>Connexion</Text>
          <Text style={styles.formSub}>Accédez à votre espace de travail</Text>
          {loginError && <Text style={styles.loginError}>{loginError}</Text>}

          <Input
            label="Adresse email"
            placeholder="votre@email.ma"
            value={email}
            onChangeText={setEmail}
            leftIcon="mail-outline"
            keyboardType="email-address"
            autoComplete="email"
            error={errors.email}
            required
          />

          <Input
            label="Mot de passe"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            leftIcon="lock-closed-outline"
            secureTextEntry
            error={errors.password}
            required
          />

          <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} style={styles.forgotWrap}>
            <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
          </TouchableOpacity>

          <Button title="Se connecter" onPress={handleLogin} loading={loading} fullWidth size="lg" style={styles.btn} />
        </View>

        {/* Demo accounts */}
        <View style={styles.demo}>
          <Text style={styles.demoTitle}>Comptes de démonstration</Text>
          {[
            { role: 'Admin', email: 'admin@autoflow.ma', pass: 'Admin123!' },
            { role: 'Mécanicien', email: 'mech1@autoflow.ma', pass: 'Staff123!' },
            { role: 'Client', email: 'client1@example.ma', pass: 'Client123!' },
          ].map(acc => (
            <TouchableOpacity
              key={acc.email}
              style={styles.demoItem}
              onPress={() => { setEmail(acc.email); setPassword(acc.pass); }}
            >
              <Text style={styles.demoRole}>{acc.role}</Text>
              <Text style={styles.demoEmail}>{acc.email}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Pas encore de compte ? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.footerLink}>S'inscrire</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.background },
  container: { flexGrow: 1, padding: Spacing.xl },
  header: { alignItems: 'center', paddingVertical: Spacing.xxxl },
  logoWrap: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  logoText: { fontSize: 28, fontWeight: '800', color: Colors.textInverse },
  appName: { fontSize: 26, fontWeight: '800', color: Colors.primary },
  tagline: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  form: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl,
    padding: Spacing.xl, marginBottom: Spacing.lg,
  },
  formTitle: { fontSize: 22, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
  formSub: { fontSize: 14, color: Colors.textSecondary, marginBottom: Spacing.xl },
  loginError: {
    color: Colors.error,
    fontSize: 13,
    marginBottom: Spacing.md,
  },
  forgotWrap: { alignSelf: 'flex-end', marginTop: -Spacing.sm, marginBottom: Spacing.md },
  forgotText: { fontSize: 13, color: Colors.accent, fontWeight: '500' },
  btn: { marginTop: Spacing.sm },
  demo: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    padding: Spacing.lg, marginBottom: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border,
  },
  demoTitle: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm },
  demoItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  demoRole: { fontSize: 13, fontWeight: '600', color: Colors.primary, width: 90 },
  demoEmail: { fontSize: 12, color: Colors.textSecondary, flex: 1, textAlign: 'right' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.sm },
  footerText: { fontSize: 14, color: Colors.textSecondary },
  footerLink: { fontSize: 14, color: Colors.accent, fontWeight: '600' },
});
