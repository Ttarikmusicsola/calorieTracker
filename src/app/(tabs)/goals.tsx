import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '@/context/AppDateContext';
import { getGoalsForDate, saveGoalsForDate } from '@/db/goalsRepo';
import { getDefaultUser, updateUserProfile } from '@/db/userRepo';
import { formatDateISO } from '@/services/nutritionCalc';
import { getSyncState, syncPendingDiaryEntries, SyncStateSummary } from '@/services/syncService';
import { Theme } from '@/theme/theme';

function toOptNum(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export default function GoalsScreen() {
  const { notifyDataChanged } = useAppContext();

  const [userId, setUserId] = useState<number>(1);
  const [ime, setIme] = useState('');
  const [starost, setStarost] = useState('');
  const [teza, setTeza] = useState('');
  const [visina, setVisina] = useState('');

  const [kcal, setKcal] = useState('2400');
  const [protein, setProtein] = useState('160');
  const [carbs, setCarbs] = useState('260');
  const [fat, setFat] = useState('75');

  const [showMicroGoals, setShowMicroGoals] = useState(false);
  const [vitC, setVitC] = useState('90');
  const [iron, setIron] = useState('8');
  const [calcium, setCalcium] = useState('1000');

  const [syncState, setSyncState] = useState<SyncStateSummary | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const user = await getDefaultUser();
    setUserId(user.id);
    setIme(user.ime);
    setStarost(user.starost != null ? String(user.starost) : '');
    setTeza(user.teza_kg != null ? String(user.teza_kg) : '');
    setVisina(user.visina_cm != null ? String(user.visina_cm) : '');

    const today = formatDateISO();
    const g = await getGoalsForDate(user.id, today);
    setKcal(String(g.ciljne_kcal));
    setProtein(String(g.ciljne_b));
    setCarbs(String(g.ciljni_oh));
    setFat(String(g.ciljne_m));
    setVitC(g.ciljni_vit_c != null ? String(g.ciljni_vit_c) : '');
    setIron(g.ciljno_zelezo != null ? String(g.ciljno_zelezo) : '');
    setCalcium(g.ciljni_kalcij != null ? String(g.ciljni_kalcij) : '');

    const sync = await getSyncState(user.id);
    setSyncState(sync);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSaveAll = async () => {
    if (!ime.trim()) {
      Alert.alert('Manjka ime', 'Vnesi svoje ime.');
      return;
    }
    const kcalNum = toOptNum(kcal);
    const bNum = toOptNum(protein);
    const ohNum = toOptNum(carbs);
    const mNum = toOptNum(fat);

    if (!kcalNum || kcalNum <= 0 || bNum === null || ohNum === null || mNum === null) {
      Alert.alert(
        'Neveljavni cilji',
        'Preveri, ali so kalorije in makrohranila veljavne številke.'
      );
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile(userId, {
        ime: ime.trim(),
        starost: toOptNum(starost),
        teza_kg: toOptNum(teza),
        visina_cm: toOptNum(visina),
      });

      await saveGoalsForDate(userId, formatDateISO(), {
        ciljne_kcal: kcalNum,
        ciljne_b: bNum,
        ciljni_oh: ohNum,
        ciljne_m: mNum,
        ciljni_vit_c: toOptNum(vitC),
        ciljno_zelezo: toOptNum(iron),
        ciljni_kalcij: toOptNum(calcium),
      });

      notifyDataChanged();
      Alert.alert('Shranjeno', 'Profil in dnevni cilji so posodobljeni.');
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncPendingDiaryEntries(userId);
      const updated = await getSyncState(userId);
      setSyncState(updated);
      Alert.alert('Sinhronizacija', res.message);
    } catch (err: unknown) {
      Alert.alert(
        'Napaka sinhronizacije',
        err instanceof Error ? err.message : 'Sinhronizacija ni uspela.'
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Moj profil</Text>
          <Text style={styles.label}>Ime</Text>
          <TextInput
            style={styles.input}
            value={ime}
            onChangeText={setIme}
            placeholder="Luka"
            placeholderTextColor={Theme.colors.textMuted}
          />
          <View style={styles.row3}>
            <View style={styles.col}>
              <Text style={styles.label}>Starost</Text>
              <TextInput
                style={styles.input}
                value={starost}
                onChangeText={setStarost}
                keyboardType="number-pad"
                placeholder="18"
                placeholderTextColor={Theme.colors.textMuted}
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Teža (kg)</Text>
              <TextInput
                style={styles.input}
                value={teza}
                onChangeText={setTeza}
                keyboardType="decimal-pad"
                placeholder="76"
                placeholderTextColor={Theme.colors.textMuted}
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Višina (cm)</Text>
              <TextInput
                style={styles.input}
                value={visina}
                onChangeText={setVisina}
                keyboardType="number-pad"
                placeholder="181"
                placeholderTextColor={Theme.colors.textMuted}
              />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dnevni cilji hranil</Text>
          <View style={styles.row2}>
            <View style={styles.col}>
              <Text style={styles.label}>Kalorije (kcal)</Text>
              <TextInput
                style={styles.input}
                value={kcal}
                onChangeText={setKcal}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Beljakovine (g)</Text>
              <TextInput
                style={styles.input}
                value={protein}
                onChangeText={setProtein}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <View style={styles.row2}>
            <View style={styles.col}>
              <Text style={styles.label}>Ogljikovi hidrati (g)</Text>
              <TextInput
                style={styles.input}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Maščobe (g)</Text>
              <TextInput
                style={styles.input}
                value={fat}
                onChangeText={setFat}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <Pressable style={styles.microToggle} onPress={() => setShowMicroGoals((v) => !v)}>
            <Text style={styles.microToggleText}>Cilji mikrohranil (opcijsko)</Text>
            <Ionicons
              name={showMicroGoals ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={Theme.colors.textSecondary}
            />
          </Pressable>

          {showMicroGoals && (
            <View style={styles.row3}>
              <View style={styles.col}>
                <Text style={styles.label}>Vit. C (mg)</Text>
                <TextInput
                  style={styles.input}
                  value={vitC}
                  onChangeText={setVitC}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Železo (mg)</Text>
                <TextInput
                  style={styles.input}
                  value={iron}
                  onChangeText={setIron}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Kalcij (mg)</Text>
                <TextInput
                  style={styles.input}
                  value={calcium}
                  onChangeText={setCalcium}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
          )}
        </View>

        <Pressable
          style={[styles.primaryBtn, saving && { opacity: 0.6 }]}
          onPress={handleSaveAll}
          disabled={saving}
        >
          <Text style={styles.primaryBtnText}>
            {saving ? 'Shranjujem...' : 'Shrani profil in cilje'}
          </Text>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.syncHeader}>
            <Ionicons name="cloud-done-outline" size={20} color={Theme.colors.primaryDark} />
            <Text style={styles.cardTitle}>Sinhronizacija med napravami</Text>
          </View>
          <Text style={styles.syncMeta}>
            Način:{' '}
            {syncState?.cloudConfigured
              ? 'Oblačni API povezan'
              : 'Offline-first lokalna baza (dodaj EXPO_PUBLIC_SYNC_API_URL za oblak)'}
          </Text>
          <Text style={styles.syncMeta}>
            Čakajoči vnosi: {syncState?.pendingCount ?? 0} · Naprava: {syncState?.deviceId ?? '–'}
          </Text>
          <Text style={styles.syncMeta}>
            Zadnja sinhronizacija:{' '}
            {syncState?.lastSyncedAt
              ? new Date(syncState.lastSyncedAt).toLocaleString('sl-SI')
              : 'Še ni bila izvedena'}
          </Text>
          <Pressable
            style={[styles.syncBtn, syncing && { opacity: 0.6 }]}
            onPress={handleSync}
            disabled={syncing}
          >
            <Ionicons name="sync-outline" size={18} color={Theme.colors.primaryDark} />
            <Text style={styles.syncBtnText}>
              {syncing ? 'Sinhroniziram...' : 'Sinhroniziraj zdaj'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.background,
    color: Theme.colors.textPrimary,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  row3: {
    flexDirection: 'row',
    gap: 8,
  },
  col: {
    flex: 1,
  },
  microToggle: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  microToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
  },
  primaryBtn: {
    height: 50,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: Theme.colors.textOnPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  syncHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  syncMeta: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 3,
  },
  syncBtn: {
    marginTop: 12,
    height: 44,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  syncBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.primaryDark,
  },
});
