import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/Colors';
import { Spacing, Radius } from '../../constants/Layout';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim()) return;
    setLoading(true);
    // In a real app, call the backend reset endpoint
    await new Promise(r => setTimeout(r, 1000));
    setLoading(false);
    setSent(true);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.back()} style={styles.back}>
        <Text style={styles.backText}>← Retour</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Mot de passe oublié</Text>
      <Text style={styles.sub}>Entrez votre email pour recevoir les instructions de réinitialisation.</Text>

      {sent ? (
        <View style={styles.success}>
          <Text style={styles.successText}>✓ Instructions envoyées à {email}</Text>
          <Text style={styles.successSub}>Vérifiez votre boîte mail.</Text>
          <Button title="Retour à la connexion" onPress={() => router.replace('/(auth)/login')} variant="outline" style={{ marginTop: Spacing.xl }} />
        </View>
      ) : (
        <View style={styles.form}>
          <Input label="Email" placeholder="votre@email.ma" value={email} onChangeText={setEmail} keyboardType="email-address" leftIcon="mail-outline" required />
          <Button title="Envoyer les instructions" onPress={handleSubmit} loading={loading} fullWidth size="lg" style={{ marginTop: Spacing.md }} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: Spacing.xl, paddingTop: 60 },
  back: { marginBottom: Spacing.xl },
  backText: { color: Colors.accent, fontSize: 15 },
  title: { fontSize: 24, fontWeight: '800', color: Colors.primary, marginBottom: Spacing.sm },
  sub: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22, marginBottom: Spacing.xl },
  form: { backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl },
  success: { alignItems: 'center', paddingTop: Spacing.xxxl },
  successText: { fontSize: 16, fontWeight: '600', color: Colors.success },
  successSub: { fontSize: 14, color: Colors.textSecondary, marginTop: Spacing.sm },
});
