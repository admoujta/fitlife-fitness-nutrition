import React from 'react';
import { View } from 'react-native';
import { T, IconButton, row } from '../ui';
import { number } from '../../constants/format';

export default function MealEntryCard({ entry, onEdit, onDelete, disabled }) {
  return (
    <View style={{ ...row, paddingVertical: 6 }}>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <T kind="label">{entry.food_name_fr || entry.food_name}</T>
        <T kind="small" color="muted">
          {number(entry.quantity_grams, 2)} g · {number(entry.calories, 1)} kcal
        </T>
        <T kind="small" color="muted">
          P {number(entry.protein)} · G {number(entry.carbs)} · L {number(entry.fat)} g
        </T>
      </View>
      <IconButton
        icon="pencil-outline"
        label={`Modifier ${entry.food_name_fr || entry.food_name}`}
        onPress={() => onEdit(entry)}
        disabled={disabled}
      />
      <IconButton
        icon="trash-outline"
        label={`Supprimer ${entry.food_name_fr || entry.food_name}`}
        onPress={() => onDelete(entry)}
        disabled={disabled}
        color="error"
      />
    </View>
  );
}
