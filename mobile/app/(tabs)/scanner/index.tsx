import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert,
  Vibration, ActivityIndicator, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CameraView as ExpoCameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { Colors } from '../../../constants/Colors';
import { Spacing, Radius } from '../../../constants/Layout';

type ScanMode = 'vehicle' | 'part' | 'general';

export default function ScannerScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<ScanMode>('vehicle');
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const hasPermission = permission?.granted ?? null;

  useEffect(() => {
    requestPermission();
  }, []);

  const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
    if (scanned || loading) return;
    setScanned(true);
    setLoading(true);
    Vibration.vibrate(100);

    try {
      if (mode === 'vehicle') {
        // Try to find vehicle by QR code or plate
        const { vehiclesApi } = await import('../../../services/api');
        try {
          const result = await vehiclesApi.getByPlate(data.toUpperCase());
          if (result.data) {
            Alert.alert(
              '✅ Véhicule trouvé',
              `${result.data.brand} ${result.data.model}\nImmatriculation : ${result.data.licensePlate}`,
              [
                { text: 'Voir la fiche', onPress: () => router.push({ pathname: '/(tabs)/vehicles/[id]', params: { id: result.data.id } } as never) },
                { text: 'Scanner autre', onPress: () => setScanned(false) },
              ]
            );
          } else {
            showNotFound(data);
          }
        } catch {
          showNotFound(data);
        }
      } else if (mode === 'part') {
        const { stockApi } = await import('../../../services/api');
        try {
          const parts = await stockApi.list({ search: data });
          if (parts.data.length > 0) {
            const part = parts.data[0];
            Alert.alert(
              '✅ Pièce trouvée',
              `${part.name}\nRéf : ${part.reference}\nStock : ${part.quantityInStock} ${part.unit}`,
              [
                { text: 'Voir la pièce', onPress: () => router.push({ pathname: '/(tabs)/stock/[id]', params: { id: part.id } } as never) },
                { text: 'Scanner autre', onPress: () => setScanned(false) },
              ]
            );
          } else {
            showNotFound(data);
          }
        } catch {
          showNotFound(data);
        }
      } else {
        Alert.alert('Code scanné', `Données : ${data}`, [
          { text: 'OK', onPress: () => setScanned(false) },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const showNotFound = (data: string) => {
    Alert.alert(
      '❌ Introuvable',
      `Aucun résultat pour : ${data}`,
      [{ text: 'Réessayer', onPress: () => setScanned(false) }]
    );
  };

  const MODES: { key: ScanMode; label: string; icon: keyof typeof Ionicons.glyphMap; desc: string }[] = [
    { key: 'vehicle', label: 'Véhicule', icon: 'car-outline', desc: 'Scanner immatriculation ou QR code' },
    { key: 'part', label: 'Pièce', icon: 'cube-outline', desc: 'Scanner code-barres ou QR code pièce' },
    { key: 'general', label: 'Général', icon: 'scan-outline', desc: 'Scanner n\'importe quel code' },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Scanner</Text>
      </View>

      {/* Mode selector */}
      <View style={styles.modes}>
        {MODES.map(m => (
          <TouchableOpacity
            key={m.key}
            style={[styles.modeBtn, mode === m.key && styles.modeBtnActive]}
            onPress={() => { setMode(m.key); setScanned(false); }}
          >
            <Ionicons name={m.icon} size={22} color={mode === m.key ? Colors.textInverse : Colors.textSecondary} />
            <Text style={[styles.modeBtnText, mode === m.key && styles.modeBtnTextActive]}>{m.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Mode description */}
      <View style={styles.descBar}>
        <Ionicons name="information-circle-outline" size={16} color={Colors.accent} />
        <Text style={styles.descText}>{MODES.find(m => m.key === mode)?.desc}</Text>
      </View>

      {/* Camera view */}
      <View style={styles.cameraWrap}>
        {hasPermission === null && (
          <View style={styles.placeholder}>
            <ActivityIndicator size="large" color={Colors.accent} />
            <Text style={styles.placeholderText}>Demande de permission...</Text>
          </View>
        )}

        {hasPermission === false && (
          <View style={styles.placeholder}>
            <Ionicons name="camera-outline" size={64} color={Colors.textMuted} />
            <Text style={styles.placeholderText}>Permission caméra refusée</Text>
            <Text style={styles.placeholderSub}>Autorisez l'accès à la caméra dans les réglages de l'application.</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={requestPermission}>
              <Text style={styles.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        {hasPermission === true && !scanned && (
          <ExpoCameraView
            style={StyleSheet.absoluteFill}
            onBarcodeScanned={handleBarCodeScanned}
            barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39'] }}
          >
            <View style={styles.overlay}>
              <View style={styles.scanFrame}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
              </View>
              <Text style={styles.scanHint}>Alignez le code dans le cadre</Text>
            </View>
          </ExpoCameraView>
        )}

        {hasPermission === true && scanned && !loading && (
          <View style={styles.placeholder}>
            <Ionicons name="checkmark-circle-outline" size={64} color={Colors.success} />
            <Text style={styles.placeholderText}>Code scanné !</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => setScanned(false)}>
              <Text style={styles.retryText}>Scanner à nouveau</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.accent} />
            <Text style={styles.loadingText}>Recherche en cours...</Text>
          </View>
        )}
      </View>

      {/* Manual entry fallback */}
      <View style={styles.manualSection}>
        <Text style={styles.manualTitle}>Ou saisir manuellement</Text>
        {mode === 'vehicle' && (
          <TouchableOpacity
            style={styles.manualBtn}
            onPress={() => router.push('/(tabs)/vehicles/index' as never)}
          >
            <Ionicons name="search-outline" size={18} color={Colors.accent} />
            <Text style={styles.manualBtnText}>Rechercher par immatriculation</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
        {mode === 'part' && (
          <TouchableOpacity
            style={styles.manualBtn}
            onPress={() => router.push('/(tabs)/stock/index' as never)}
          >
            <Ionicons name="search-outline" size={18} color={Colors.accent} />
            <Text style={styles.manualBtnText}>Rechercher une pièce</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, padding: Spacing.lg },
  title: { fontSize: 20, fontWeight: '700', color: Colors.textInverse },
  modes: { flexDirection: 'row', backgroundColor: Colors.surface, padding: Spacing.sm, gap: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: Spacing.sm, borderRadius: Radius.md, backgroundColor: Colors.background },
  modeBtnActive: { backgroundColor: Colors.primary },
  modeBtnText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  modeBtnTextActive: { color: Colors.textInverse },
  descBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, backgroundColor: Colors.infoLight },
  descText: { fontSize: 13, color: Colors.info },
  cameraWrap: { flex: 1, backgroundColor: '#000', position: 'relative' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.xl },
  placeholderText: { fontSize: 16, color: Colors.textMuted, textAlign: 'center' },
  placeholderSub: { fontSize: 13, color: Colors.textMuted, textAlign: 'center' },
  retryBtn: { backgroundColor: Colors.primary, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md, borderRadius: Radius.md },
  retryText: { color: Colors.textInverse, fontWeight: '600' },
  loadingOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', gap: Spacing.md },
  loadingText: { color: Colors.textInverse, fontSize: 16 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scanFrame: { width: 240, height: 240, position: 'relative' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: Colors.accent, borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  scanHint: { color: Colors.textInverse, fontSize: 14, marginTop: 20, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  manualSection: { backgroundColor: Colors.surface, padding: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.border },
  manualTitle: { fontSize: 12, color: Colors.textMuted, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  manualBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.sm },
  manualBtnText: { flex: 1, fontSize: 14, color: Colors.textPrimary, fontWeight: '500' },
});
