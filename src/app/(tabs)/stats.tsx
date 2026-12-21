import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { getStatsForDays } from '@/db/diaryRepo';
import { getDefaultUser } from '@/db/userRepo';
import { formatDateISO, round1 } from '@/services/nutritionCalc';
import { Theme } from '@/theme/theme';
import { DailyStatPoint } from '@/types/models';

export default function StatsScreen() {
  const [period, setPeriod] = useState<7 | 30>(7);
  const [points, setPoints] = useState<DailyStatPoint[]>([]);
  const { width } = useWindowDimensions();

  const loadStats = useCallback(async () => {
    const user = await getDefaultUser();
    const data = await getStatsForDays(user.id, formatDateISO(), period);
    setPoints(data);
  }, [period]);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const summary = useMemo(() => {
    const activeDays = points.filter((p) => p.kcal > 0);
    const divisor = activeDays.length || 1;
    const avgKcal = Math.round(activeDays.reduce((s, p) => s + p.kcal, 0) / divisor);
    const avgB = round1(activeDays.reduce((s, p) => s + p.beljakovine, 0) / divisor);
    const avgOh = round1(activeDays.reduce((s, p) => s + p.oh, 0) / divisor);
    const avgM = round1(activeDays.reduce((s, p) => s + p.mascobe, 0) / divisor);

    const macroKcal = avgB * 4 + avgOh * 4 + avgM * 9;
    const pctB = macroKcal > 0 ? Math.round(((avgB * 4) / macroKcal) * 100) : 0;
    const pctOh = macroKcal > 0 ? Math.round(((avgOh * 4) / macroKcal) * 100) : 0;
    const pctM = macroKcal > 0 ? Math.round(((avgM * 9) / macroKcal) * 100) : 0;

    return {
      loggedDays: activeDays.length,
      avgKcal,
      avgB,
      avgOh,
      avgM,
      pctB,
      pctOh,
      pctM,
    };
  }, [points]);

  const chartWidth = Math.max(260, width - 64);
  const chartHeight = 180;
  const topPad = 14;
  const bottomPad = 24;
  const plotHeight = chartHeight - topPad - bottomPad;

  const goalKcal = points[points.length - 1]?.ciljne_kcal ?? 2400;
  const maxVal = Math.max(goalKcal * 1.15, ...points.map((p) => p.kcal), 500);
  const goalY = topPad + plotHeight - (goalKcal / maxVal) * plotHeight;

  const barGap = period === 7 ? 10 : 3;
  const barWidth = Math.max(
    4,
    (chartWidth - barGap * (points.length + 1)) / Math.max(1, points.length)
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.periodSwitch}>
        {([7, 30] as const).map((days) => {
          const active = period === days;
          return (
            <Pressable
              key={days}
              style={[styles.periodBtn, active && styles.periodBtnActive]}
              onPress={() => setPeriod(days)}
            >
              <Text style={[styles.periodText, active && styles.periodTextActive]}>
                Zadnjih {days} dni
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        <View style={styles.chartHeader}>
          <Text style={styles.cardTitle}>Dnevni vnos kalorij</Text>
          <Text style={styles.goalTag}>Cilj: {Math.round(goalKcal)} kcal</Text>
        </View>

        <Svg width={chartWidth} height={chartHeight}>
          <Line
            x1={0}
            y1={goalY}
            x2={chartWidth}
            y2={goalY}
            stroke={Theme.colors.primaryDark}
            strokeWidth={1.5}
            strokeDasharray="5,4"
          />

          {points.map((pt, idx) => {
            const x = barGap + idx * (barWidth + barGap);
            const h = pt.kcal > 0 ? Math.max(4, (pt.kcal / maxVal) * plotHeight) : 2;
            const y = topPad + plotHeight - h;
            const over = pt.kcal > pt.ciljne_kcal * 1.05;
            const fill =
              pt.kcal === 0
                ? Theme.colors.ringTrack
                : over
                  ? Theme.colors.caloriesOver
                  : Theme.colors.primary;

            const showLabel = period === 7 || idx % 5 === 0 || idx === points.length - 1;
            const dayNum = pt.datum.slice(8, 10);

            return (
              <React.Fragment key={pt.datum}>
                <Rect x={x} y={y} width={barWidth} height={h} rx={4} fill={fill} />
                {showLabel && (
                  <SvgText
                    x={x + barWidth / 2}
                    y={chartHeight - 6}
                    fontSize={10}
                    fill={Theme.colors.textSecondary}
                    textAnchor="middle"
                  >
                    {dayNum}
                  </SvgText>
                )}
              </React.Fragment>
            );
          })}
        </Svg>

        <Text style={styles.chartNote}>
          Zabeleženi dnevi: {summary.loggedDays} / {period} (črtkana linija prikazuje dnevni cilj)
        </Text>
      </View>

      <View style={styles.summaryGrid}>
        <View style={styles.statTile}>
          <Text style={[styles.statBig, { color: Theme.colors.calories }]}>{summary.avgKcal}</Text>
          <Text style={styles.statLabel}>Povprečno kcal / dan</Text>
        </View>
        <View style={styles.statTile}>
          <Text style={[styles.statBig, { color: Theme.colors.protein }]}>{summary.avgB} g</Text>
          <Text style={styles.statLabel}>Beljakovine ({summary.pctB} %)</Text>
        </View>
        <View style={styles.statTile}>
          <Text style={[styles.statBig, { color: Theme.colors.carbs }]}>{summary.avgOh} g</Text>
          <Text style={styles.statLabel}>Ogljikovi hidrati ({summary.pctOh} %)</Text>
        </View>
        <View style={styles.statTile}>
          <Text style={[styles.statBig, { color: Theme.colors.fat }]}>{summary.avgM} g</Text>
          <Text style={styles.statLabel}>Maščobe ({summary.pctM} %)</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Razmerje makrohranil</Text>
        <View style={styles.ratioTrack}>
          {summary.pctB > 0 && (
            <View
              style={[
                styles.ratioSegment,
                { flex: summary.pctB, backgroundColor: Theme.colors.protein },
              ]}
            />
          )}
          {summary.pctOh > 0 && (
            <View
              style={[
                styles.ratioSegment,
                { flex: summary.pctOh, backgroundColor: Theme.colors.carbs },
              ]}
            />
          )}
          {summary.pctM > 0 && (
            <View
              style={[
                styles.ratioSegment,
                { flex: summary.pctM, backgroundColor: Theme.colors.fat },
              ]}
            />
          )}
        </View>
        <View style={styles.legendRow}>
          <Text style={[styles.legendText, { color: Theme.colors.protein }]}>
            ● Beljakovine {summary.pctB}%
          </Text>
          <Text style={[styles.legendText, { color: Theme.colors.carbs }]}>
            ● OH {summary.pctOh}%
          </Text>
          <Text style={[styles.legendText, { color: Theme.colors.fat }]}>
            ● Maščobe {summary.pctM}%
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  content: {
    padding: Theme.spacing.md,
    gap: Theme.spacing.md,
    paddingBottom: 32,
  },
  periodSwitch: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: Theme.radius.sm,
  },
  periodBtnActive: {
    backgroundColor: Theme.colors.surfaceSoft,
  },
  periodText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  periodTextActive: {
    color: Theme.colors.primaryDark,
    fontWeight: '700',
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: Theme.spacing.md,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  goalTag: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
    backgroundColor: Theme.colors.surfaceSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Theme.radius.full,
  },
  chartNote: {
    marginTop: 8,
    fontSize: 12,
    color: Theme.colors.textSecondary,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statTile: {
    width: '48%',
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 14,
  },
  statBig: {
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 4,
  },
  ratioTrack: {
    flexDirection: 'row',
    height: 12,
    borderRadius: Theme.radius.full,
    overflow: 'hidden',
    backgroundColor: Theme.colors.ringTrack,
    marginTop: 12,
  },
  ratioSegment: {
    height: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
