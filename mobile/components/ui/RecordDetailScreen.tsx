import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from './Card';
import { PageHeader } from './PageHeader';
import { Colors } from '../../constants/Colors';
import { Spacing } from '../../constants/Layout';

export interface RecordDetailField {
  label: string;
  value: string;
}

export interface RecordDetailSection {
  title: string;
  fields: RecordDetailField[];
  emptyMessage?: string;
}

interface RecordDetailScreenProps {
  title: string;
  subtitle?: string;
  loading: boolean;
  error: string | null;
  sections: RecordDetailSection[];
}

export function RecordDetailScreen({
  title,
  subtitle,
  loading,
  error,
  sections,
}: RecordDetailScreenProps) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <PageHeader title={title} subtitle={subtitle} showBack />
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.accent} />
        </View>
      ) : error ? (
        <View style={styles.messageWrap}>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {sections.map(section => (
            <Card key={section.title} style={styles.section}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              {section.fields.length ? section.fields.map((field, index) => (
                <View key={`${field.label}-${index}`} style={styles.field}>
                  <Text style={styles.label}>{field.label}</Text>
                  <Text style={styles.value}>{field.value || '—'}</Text>
                </View>
              )) : (
                <Text style={styles.empty}>{section.emptyMessage || 'Aucune donnée.'}</Text>
              )}
            </Card>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  messageWrap: { flex: 1, padding: Spacing.lg, justifyContent: 'center' },
  error: { color: Colors.error, fontSize: 15, textAlign: 'center' },
  content: { padding: Spacing.lg, gap: Spacing.md },
  section: { gap: Spacing.sm },
  sectionTitle: { color: Colors.primary, fontSize: 16, fontWeight: '700' },
  field: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.lg },
  label: { flex: 1, color: Colors.textSecondary, fontSize: 13 },
  value: { flex: 1, color: Colors.textPrimary, fontSize: 13, fontWeight: '500', textAlign: 'right' },
  empty: { color: Colors.textMuted, fontSize: 13 },
});
