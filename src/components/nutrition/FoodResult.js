import React from 'react';
import { Pressable, View } from 'react-native';
import { useFitTheme } from '../../context/ThemeContext';
import { Icon, T, row } from '../ui';
import { number } from '../../constants/format';

export default function FoodResult({ food, onSelect, disabled }) {
  const { theme } = useFitTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => onSelect(food)}
      style={({ pressed }) => [
        {
          ...row,
          padding: 12,
          borderRadius: 12,
          backgroundColor: theme.surfaceAlt,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Icon name="nutrition-outline" />
      <View style={{ flex: 1, gap: 3 }}>
        <T kind="label">{food.display_name_fr || food.name}</T>
        <T kind="small" color="muted">
          P {number(food.protein_per_100g)} · G {number(food.carbs_per_100g)} · L {number(food.fat_per_100g)}{' '}
          g
        </T>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <T kind="label" color="primary">
          {number(food.calories_per_100g, 0)}
        </T>
        <T kind="small" color="muted">
          kcal/100 g
        </T>
      </View>
      <Icon name="add-circle-outline" size={20} />
    </Pressable>
  );
}
