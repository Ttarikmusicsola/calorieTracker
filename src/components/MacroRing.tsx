import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { calculateProgressRatio } from '@/services/nutritionCalc';
import { Theme } from '@/theme/theme';

export interface MacroRingProps {
  label: string;
  current: number;
  target: number;
  unit: string;
  color: string;
  overColor?: string;
  size?: number;
  strokeWidth?: number;
  testID?: string;
}

export function MacroRing({
  label,
  current,
  target,
  unit,
  color,
  overColor,
  size = 72,
  strokeWidth = 7,
  testID,
}: MacroRingProps) {
  const ratio = calculateProgressRatio(current, target);
  const clamped = Math.min(ratio, 1);
  const isOver = Boolean(overColor && ratio > 1.05);
  const activeColor = isOver && overColor ? overColor : color;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped);
  const center = size / 2;

  const displayCurrent = unit === 'kcal' ? Math.round(current) : Math.round(current);
  const displayTarget = Math.round(target);

  return (
    <View style={styles.container} testID={testID}>
      <View style={[styles.ringWrapper, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={Theme.colors.ringTrack}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={activeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${center}, ${center}`}
          />
        </Svg>
        <View style={styles.centerText}>
          <Text
            style={[styles.valueText, isOver && { color: Theme.colors.caloriesOver }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {displayCurrent}
          </Text>
          <Text style={styles.unitText}>{unit}</Text>
        </View>
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.targetText} numberOfLines={1}>
        / {displayTarget}
        {unit === 'kcal' ? '' : unit}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
  },
  ringWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  valueText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  unitText: {
    fontSize: 10,
    fontWeight: '500',
    color: Theme.colors.textSecondary,
    marginTop: -2,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginTop: 6,
  },
  targetText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
