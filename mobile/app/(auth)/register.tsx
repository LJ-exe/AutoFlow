import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { Spacing, Radius } from '../../constants/Layout';

export default function RegisterScreen() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '', firstName: '', lastName: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: string) => (val: string) => setForm(f => ({ ...f, [key]: val }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = 'Prénom requis';
    if (!form.lastName.trim()) e.lastName = 'Nom requis';
    if (!form.email.trim()) e.email = 'Email requis';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email invalide';
    if (!form.password) e.password = 'Mot de passe requis';
    else if (form.password.length < 6) e.password = 'Minimum 6 caractères';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Les mots de passe ne correspondent pas';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { authApi, tokenStorage } = await import('../../services/api');
      const { data } = await authApi.register({
        email: form.email.trim().toLowerCase(),
        password: form.password,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim() || undefined,
      });
      await tokenStorage.set(data.token);
      await login(form.email.trim().toLowerCase(), form.password);
    } catch (err: unknown) {
      Alert.alert('Erreur', err instanceof Error ? err.message : 'Inscription échouée');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Retour</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Créer un compte</Text>
          <Text style={styles.sub}>Accès client AutoFlow ERP</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.row}>
            <Input label="Prénom" placeholder="Ahmed" value={form.firstName} onChangeText={set('firstName')} error={errors.firstName} required containerStyle={styles.half} />
            <Input label="Nom" placeholder="Benali" value={form.lastName} onChangeText={set('lastName')} error={errors.lastName} required containerStyle={styles.half} />
          </View>
          <Input label="Email" placeholder="email@example.ma" value={form.email} onChangeText={set('email')} keyboardType="email-address" leftIcon="mail-outline" error={errors.email} required />
          <Input label="Téléphone" placeholder="0612345678" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" leftIcon="call-outline" />
          <Input label="Mot de passe" placeholder="••••••••" value={form.password} onChangeText={set('password')} leftIcon="lock-closed-outline" secureTextEntry error={errors.password} required />
          <Input label="Confirmer le mot de passe" placeholder="••••••••" value={form.confirmPassword} onChangeText={set('confirmPassword')} leftIcon="lock-closed-outline" secureTextEntry error={errors.confirmPassword} required />
          <Button title="Créer mon compte" onPress={handleRegister} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
        </View>

        <View style={styles.footer}>
          <Text style={{ color: Colors.textSecondary }}>Déjà un compte ? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={{ color: Colors.accent, fontWeight: '600' }}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: Spacing.xl },
  header: { paddingVertical: Spacing.xl },
  backBtn: { marginBottom: Spacing.md },
  backText: { color: Colors.accent, fontSize: 15 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.primary },
  sub: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  form: { backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl },
  row: { flexDirection: 'row', gap: Spacing.md },
  half: { flex: 1 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.lg },
});
