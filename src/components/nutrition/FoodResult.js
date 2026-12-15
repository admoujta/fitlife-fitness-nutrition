import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function FoodResult({ food, onSelect, disabled }) {
  return (
    <Pressable style={styles.card} disabled={disabled} onPress={() => onSelect(food)}>
      <View style={styles.row}>
        <Text style={styles.name}>{food.name}</Text>
        <Text style={styles.cal}>{food.calories_per_100g} kcal/100g</Text>
      </View>
      <Text style={styles.macros}>P {food.protein_per_100g} g · C {food.carbs_per_100g} g · F {food.fat_per_100g} g</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 12, marginVertical: 5, borderRadius: 10, backgroundColor: '#F7FAF8' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { color: '#173B2F', fontWeight: '700', flex: 1 },
  cal: { color: '#147D59', fontWeight: '700' },
  macros: { color: '#64748B', fontSize: 12, marginTop: 5 },
});
