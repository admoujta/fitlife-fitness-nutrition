import React from 'react';
import { View } from 'react-native';
import { T, IconButton, row } from '../ui';
import { useLocale } from '../../i18n';

export default function MealEntryCard({ entry, onEdit, onDelete, disabled }) {
  const { t, number, foodLabel } = useLocale();
  return (
    <View style={{ ...row, paddingVertical: 6 }}>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <T kind="label">{foodLabel(entry)}</T>
        {entry.source_reference?.startsWith('ai:') && (
          <T kind="small" color="energy">
            {t('Estimation IA')}
          </T>
        )}
        <T kind="small" color="muted">
          {number(entry.quantity_grams, 2)} {t('g')} · {number(entry.calories, 1)} {t('kcal')}
        </T>
        <T kind="small" color="muted">
          {t('P {p} · G {c} · L {f} g', {
            p: number(entry.protein),
            c: number(entry.carbs),
            f: number(entry.fat),
          })}
        </T>
      </View>
      <IconButton
        icon="pencil-outline"
        label={t('Modifier {food}', { food: foodLabel(entry) })}
        onPress={() => onEdit(entry)}
        disabled={disabled}
      />
      <IconButton
        icon="trash-outline"
        label={t('Supprimer {food}', { food: foodLabel(entry) })}
        onPress={() => onDelete(entry)}
        disabled={disabled}
        color="error"
      />
    </View>
  );
}
