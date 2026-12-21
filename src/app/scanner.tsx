import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AddToDiaryModal } from '@/components/AddToDiaryModal';
import { useAppContext } from '@/context/AppDateContext';
import { addDiaryEntry } from '@/db/diaryRepo';
import { getDefaultUser } from '@/db/userRepo';
import { lookupFoodByBarcode } from '@/services/foodLookupService';
import { Theme } from '@/theme/theme';
import { FoodItem, MealType } from '@/types/models';

export default function ScannerScreen() {
  const router = useRouter();
  const { selectedDate, activeMeal, setActiveMeal, notifyDataChanged } = useAppContext();
  const [permission, requestPermission] = useCameraPermissions();

  const [torch, setTorch] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(false);

  const [manualCodeOpen, setManualCodeOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');

  const [foundFood, setFoundFood] = useState<FoodItem | null>(null);
  const [foundWarning, setFoundWarning] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{ barcode: string; message: string } | null>(null);

  const processBarcode = async (barcode: string) => {
    const clean = barcode.trim();
    if (!clean || locked) return;

    setLocked(true);
    setLoading(true);
    setErrorState(null);
    setFoundWarning(null);

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Haptics niso na voljo na vseh napravah
    }

    try {
      const result = await lookupFoodByBarcode(clean);

      if (result.status === 'found_local') {
        setFoundFood(result.food);
        if (result.stale) {
          setFoundWarning('Uporabljen je starejši lokalni zapis (ni bilo povezave s strežnikom).');
        }
      } else if (result.status === 'found_api') {
        setFoundFood(result.food);
        if (result.missingFields.length > 0) {
          setFoundWarning(
            `Pri izdelku iz API-ja manjkajo podatki: ${result.missingFields.join(', ')}.`
          );
        }
      } else {
        setErrorState({ barcode: result.barcode, message: result.message });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (result.data) {
      processBarcode(result.data);
    }
  };

  const handleConfirmDiary = async (meal: MealType, grams: number) => {
    if (!foundFood) return;
    const user = await getDefaultUser();
    await addDiaryEntry(user.id, foundFood, selectedDate, meal, grams);
    setActiveMeal(meal);
    notifyDataChanged();
    setFoundFood(null);
    router.back();
  };

  if (!permission) {
    return (
      <View style={styles.permissionBox}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionBox}>
        <Ionicons name="camera-outline" size={56} color={Theme.colors.primary} />
        <Text style={styles.permTitle}>Dostop do kamere</Text>
        <Text style={styles.permSub}>
          Za skeniranje črtnih kod na embalaži živil potrebuje aplikacija dovoljenje za kamero.
        </Text>
        <Pressable style={styles.primaryBtn} onPress={requestPermission}>
          <Text style={styles.primaryBtnText}>Dovoli kamero</Text>
        </Pressable>
        <Pressable style={styles.secondaryBtn} onPress={() => router.replace('/manual-food')}>
          <Text style={styles.secondaryBtnText}>Uporabi ročni vnos</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={{ marginTop: 12 }}>
          <Text style={styles.cancelText}>Nazaj</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{
          barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
        }}
        onBarcodeScanned={locked ? undefined : handleBarcodeScanned}
      />

      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        <View style={styles.topRow}>
          <Pressable style={styles.roundIconBtn} onPress={() => router.back()}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
          <Pressable style={styles.roundIconBtn} onPress={() => setTorch((t) => !t)}>
            <Ionicons name={torch ? 'flash' : 'flash-off'} size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.frameContainer}>
          <View style={styles.scanFrame} />
          <Text style={styles.hintText}>
            {loading ? 'Iščem podatke o izdelku...' : 'Usmeri kamero v črtno kodo na embalaži'}
          </Text>
          {loading && (
            <ActivityIndicator
              size="large"
              color={Theme.colors.primary}
              style={{ marginTop: 12 }}
            />
          )}
        </View>

        {errorState && (
          <View style={styles.errorCard}>
            <Text style={styles.errorCardTitle}>Izdelek ni bil najden ({errorState.barcode})</Text>
            <Text style={styles.errorCardMsg}>{errorState.message}</Text>
            <View style={styles.errorActions}>
              <Pressable
                style={styles.errorSecondary}
                onPress={() => {
                  setErrorState(null);
                  setLocked(false);
                }}
              >
                <Text style={styles.errorSecondaryText}>Skeniraj znova</Text>
              </Pressable>
              <Pressable
                style={styles.errorPrimary}
                onPress={() =>
                  router.replace({
                    pathname: '/manual-food',
                    params: { barcode: errorState.barcode },
                  })
                }
              >
                <Text style={styles.errorPrimaryText}>Dodaj ročno</Text>
              </Pressable>
            </View>
          </View>
        )}

        {manualCodeOpen && (
          <View style={styles.manualCodeBox}>
            <TextInput
              style={styles.manualCodeInput}
              value={manualCode}
              onChangeText={setManualCode}
              keyboardType="number-pad"
              placeholder="Vnesi črtno kodo (npr. 38388...)"
              placeholderTextColor={Theme.colors.textMuted}
              autoFocus
            />
            <Pressable
              style={styles.manualCodeSubmit}
              onPress={() => {
                setManualCodeOpen(false);
                processBarcode(manualCode);
              }}
            >
              <Text style={styles.primaryBtnText}>Poišči</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.bottomRow}>
          <Pressable style={styles.bottomActionBtn} onPress={() => setManualCodeOpen((v) => !v)}>
            <Ionicons name="keypad-outline" size={18} color="#FFFFFF" />
            <Text style={styles.bottomActionText}>Vnesi kodo</Text>
          </Pressable>
          <Pressable style={styles.bottomActionBtn} onPress={() => router.replace('/manual-food')}>
            <Ionicons name="create-outline" size={18} color="#FFFFFF" />
            <Text style={styles.bottomActionText}>Ročni vnos</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <AddToDiaryModal
        visible={Boolean(foundFood)}
        food={foundFood}
        initialMeal={activeMeal}
        warningMessage={foundWarning}
        onClose={() => {
          setFoundFood(null);
          setLocked(false);
        }}
        onConfirm={handleConfirmDiary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: Theme.spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  roundIconBtn: {
    width: 44,
    height: 44,
    borderRadius: Theme.radius.full,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frameContainer: {
    alignItems: 'center',
  },
  scanFrame: {
    width: 260,
    height: 150,
    borderWidth: 3,
    borderColor: Theme.colors.primary,
    borderRadius: 18,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  hintText: {
    marginTop: 16,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    overflow: 'hidden',
  },
  errorCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    gap: 8,
  },
  errorCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  errorCardMsg: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  errorSecondary: {
    flex: 1,
    height: 42,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorSecondaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  errorPrimary: {
    flex: 1,
    height: 42,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textOnPrimary,
  },
  manualCodeBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Theme.colors.surface,
    padding: 10,
    borderRadius: Theme.radius.md,
  },
  manualCodeInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
    borderRadius: Theme.radius.sm,
    paddingHorizontal: 10,
    color: Theme.colors.textPrimary,
  },
  manualCodeSubmit: {
    paddingHorizontal: 16,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.colors.primary,
    justifyContent: 'center',
  },
  bottomRow: {
    flexDirection: 'row',
    gap: 12,
  },
  bottomActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: Theme.radius.md,
    backgroundColor: 'rgba(17, 24, 39, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  bottomActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  permissionBox: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.xl,
    gap: 12,
  },
  permTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  permSub: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  primaryBtn: {
    width: '100%',
    height: 48,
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
  secondaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: Theme.colors.primaryDark,
    fontSize: 15,
    fontWeight: '700',
  },
  cancelText: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
});
