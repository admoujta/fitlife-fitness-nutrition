import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function MealEntryCard({ entry, onEdit, onDelete, disabled }) {
  return (
    <View style={styles.card}>
      <View style={styles.info}>
        <Text style={styles.name}>{entry.food_name}</Text>
        <Text style={styles.sub}>{entry.meal_type} · {entry.quantity_grams} g · {entry.calories} kcal</Text>
        <Text style={styles.sub}>P {entry.protein} g · C {entry.carbs} g · F {entry.fat} g</Text>
      </View>
      <View style={styles.actions}>
        <Pressable disabled={disabled} onPress={() => onEdit(entry)}><Text style={styles.edit}>Edit</Text></Pressable>
        <Pressable disabled={disabled} onPress={() => onDelete(entry)}><Text style={styles.delete}>Delete</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#F7FAF8', padding: 12, borderRadius: 10, marginVertical: 5, flexDirection: 'row' },
  info: { flex: 1 },
  name: { color: '#173B2F', fontWeight: '700' },
  sub: { color: '#64748B', fontSize: 12, marginTop: 4 },
  actions: { justifyContent: 'space-around', paddingLeft: 10 },
  edit: { color: '#147D59', fontWeight: '700', padding: 4 },
  delete: { color: '#B42318', fontWeight: '700', padding: 4 },
});
