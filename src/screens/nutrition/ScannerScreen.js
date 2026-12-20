import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFitTheme } from '../../context/ThemeContext';
import {
  Button,
  Card,
  Chips,
  ErrorState,
  Feedback,
  Icon,
  IconButton,
  Input,
  SectionHeader,
  Skeleton,
  T,
  row,
} from '../../components/ui';
import { Touch, haptic } from '../../components/ui/motion';
import FeaturePage from '../../components/ui/FeaturePage';
import { number, todayUTC } from '../../constants/format';
import { useMutation, uiError } from '../../hooks/useMutation';
import { getScans, scanProduct } from '../../services/scanService';
import { createMealEntry, setFoodFavorite } from '../../services/nutritionService';
import useDashboardLoad from '../dashboard/useDashboardLoad';
import CameraPanel from './CameraPanel';
import { parsePortion, isJournalDate, mealTimestampForDay } from './nutritionValues';
import { validBarcode, labelValues, nutrients, portionAmount } from './productValues';
import { MEALS } from './meals';

function LabelEditor({ initial, onSubmit, cancel, busy, error }) {
  const [fields, setFields] = useState(initial);
  function field(key) {
    return {
      value: fields[key] ?? '',
      editable: !busy,
      onChangeText: (value) => setFields({ ...fields, [key]: value }),
    };
  }
  const values = labelValues(fields);
  return (
    <Card>
      <T kind="section">Recopier l’étiquette</T>
      <T color="muted">Valeurs pour 100 g. Indique un zéro uniquement s’il est inscrit sur le produit.</T>
      <Input label="Nom du produit" {...field('name')} maxLength={120} />
      <Input label="Marque (facultatif)" {...field('brand')} maxLength={120} />
      <View style={[row, { flexWrap: 'wrap', alignItems: 'flex-end' }]}>
        {Object.entries(nutrients).map(([key, label], index) => (
          <Input
            key={key}
            style={{ width: '47%', flexGrow: 1 }}
            label={label + (key === 'calories' ? ' (kcal)' : ' (g)') + (index > 3 ? ' · facultatif' : '')}
            keyboardType="decimal-pad"
            {...field(key)}
          />
        ))}
      </View>
      {!values && (
        <T kind="small" color="muted">
          Nom, calories, protéines, glucides et lipides requis. Deux décimales maximum.
        </T>
      )}
      <Feedback error message={error} />
      <Button label="Valider la fiche" busy={busy} disabled={!values} onPress={() => onSubmit(values)} />
      <Button secondary label="Annuler" disabled={busy} onPress={cancel} />
    </Card>
  );
}

function Product({ product, change, edit, reset, day }) {
  const { theme, reducedMotion } = useFitTheme();
  const [quantity, setQuantity] = useState('100');
  const [meal, setMeal] = useState('lunch');
  const [failed, fail] = useState(false);
  const { busy, error, run } = useMutation();
  const portion = parsePortion(quantity);
  function add() {
    run(async () => {
      await createMealEntry({
        food: product.food,
        meal_type: meal,
        quantity_grams: portion.decimal,
        consumed_at: mealTimestampForDay(day),
      });
      if (!reducedMotion) haptic(true);
      if (router.canGoBack()) router.back();
      else router.replace('/nutrition');
    });
  }
  function favorite() {
    run(async () => {
      await setFoodFavorite(product.food, !product.favorite);
      change({ ...product, favorite: !product.favorite });
    });
  }
  return (
    <>
      <Card gradient={theme.hero}>
        <View style={row}>
          {product.image && !failed ? (
            <Image
              accessibilityLabel={product.name}
              resizeMode="contain"
              style={{ height: 88, width: 74, borderRadius: 14, backgroundColor: '#FFFFFF' }}
              source={{ uri: product.image }}
              onError={() => fail(true)}
            />
          ) : (
            <Icon name="nutrition" color="energy" size={36} />
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <T kind="section">{product.name || 'Produit sans nom'}</T>
            {!!product.brand && (
              <T kind="small" color="muted">
                {product.brand}
              </T>
            )}
            <T kind="small" color="muted">
              {product.barcode}
            </T>
          </View>
          {!!product.food && (
            <IconButton
              label={product.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              icon={product.favorite ? 'heart' : 'heart-outline'}
              color="goals"
              disabled={busy}
              onPress={favorite}
            />
          )}
        </View>
        <View style={[row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
          <T kind="label">Nutri-Score · {product.nutriscore ?? 'Inconnu'}</T>
          {product.source !== 'manual' ? (
            <Touch
              accessibilityLabel="Voir sur Open Food Facts"
              onPress={() =>
                run(() => Linking.openURL('https://world.openfoodfacts.org/product/' + product.barcode))
              }
            >
              <T kind="label" color="primary">
                Open Food Facts ↗
              </T>
            </Touch>
          ) : (
            <T kind="small" color="muted">
              Saisie personnelle
            </T>
          )}
        </View>
        {product.source !== 'manual' && (
          <T kind="small" color="muted">
            © Contributeurs Open Food Facts · ODbL · Images CC BY-SA
            {product.source === 'off+manual' ? ' · Fiche complétée manuellement' : ''}
          </T>
        )}
      </Card>
      <Card>
        <Input
          label="Quantité (g)"
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="decimal-pad"
          editable={!busy}
        />
        <Chips
          values={[50, 100, 150, 200].map((g) => ({ value: String(g), label: g + ' g' }))}
          value={quantity}
          onChange={setQuantity}
        />
        {!portion && <Feedback error message="Entre 0,01 et 100 000 g, avec deux décimales maximum." />}
        <View style={row}>
          <T style={{ flex: 1 }} kind="label" color="muted">
            Nutriments
          </T>
          <T kind="label" color="muted">
            100 g
          </T>
          <T kind="label" color="primary" style={{ width: 82, textAlign: 'right' }}>
            Portion
          </T>
        </View>
        {Object.entries(nutrients).map(([key, label]) => (
          <View key={key} style={row}>
            <T kind="label" style={{ flex: 1 }}>
              {label} {key === 'calories' ? '(kcal)' : '(g)'}
            </T>
            <T kind="label" color="muted">
              {number(product[key], 2)}
            </T>
            <T kind="label" color="primary" style={{ width: 82, textAlign: 'right' }}>
              {number(portionAmount(product[key], portion), 2)}
            </T>
          </View>
        ))}
        <T kind="small" color="muted">
          Le tiret indique une valeur inconnue. Vérifie les données sur l’emballage.
        </T>
      </Card>
      <Feedback message={error} error />
      {product.food ? (
        <Card>
          <SectionHeader title="Repas" detail={day} />
          <Chips values={MEALS} value={meal} onChange={setMeal} accent="energy" />
          <Button
            label="Ajouter au journal"
            icon="add"
            accent="fitness"
            disabled={!portion}
            busy={busy}
            onPress={add}
          />
        </Card>
      ) : (
        <Card>
          <T color="muted">
            Complète les valeurs manquantes pour pouvoir ajouter ce produit au journal et aux favoris.
          </T>
          <Button label="Compléter la fiche" onPress={edit} />
        </Card>
      )}
      <Button label="Scanner un autre produit" icon="scan" secondary disabled={busy} onPress={reset} />
    </>
  );
}

export default function ScannerScreen() {
  const { day: requested } = useLocalSearchParams();
  const day =
    typeof requested === 'string' && isJournalDate(requested) && requested <= todayUTC()
      ? requested
      : todayUTC();
  const { reducedMotion } = useFitTheme();
  const [code, setCode] = useState('');
  const [selected, select] = useState(null);
  const [manual, edit] = useState(false);
  const [error, show] = useState('');
  const [busy, wait] = useState(false);
  const [limit, expand] = useState(5);
  const pending = useRef(null);
  const scroll = useRef(null);
  const history = useDashboardLoad(getScans);
  useEffect(() => () => pending.current?.abort(), []);
  function top() {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function display(product) {
    select(product);
    setCode(product.barcode);
    edit(false);
    show('');
    top();
  }
  async function lookup(barcode, label) {
    if (pending.current) return;
    if (!validBarcode(barcode)) {
      show('Entre un code de 8, 12, 13 ou 14 chiffres.');
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setCode(barcode);
    show('');
    wait(true);
    try {
      const product = await scanProduct(barcode, label, controller.signal);
      if (controller.signal.aborted) return;
      display(product);
      if (!reducedMotion) haptic(true);
    } catch (e) {
      if (controller.signal.aborted) return;
      show(
        e.status === 404
          ? 'Produit introuvable. Vérifie le code ou recopie l’étiquette.'
          : e.status === 429
            ? 'Trop de recherches. Réessaie dans une minute.'
            : uiError(e, 'Recherche indisponible. Réessaie ou saisis les valeurs manuellement.'),
      );
    } finally {
      if (!controller.signal.aborted) {
        wait(false);
        pending.current = null;
      }
    }
  }
  function reset() {
    select(null);
    setCode('');
    show('');
    history.refresh();
    top();
  }
  return (
    <FeaturePage
      title={manual ? 'Étiquette' : selected ? 'Mon produit' : 'Scanner'}
      back="/nutrition"
      scrollRef={scroll}
    >
      {manual ? (
        <LabelEditor
          initial={selected ?? {}}
          busy={busy}
          error={error}
          onSubmit={(values) => lookup(code, values)}
          cancel={() => {
            edit(false);
            show('');
            top();
          }}
        />
      ) : selected ? (
        <Product
          product={selected}
          change={select}
          edit={() => {
            edit(true);
            top();
          }}
          reset={reset}
          day={day}
        />
      ) : (
        <>
          {busy ? (
            <>
              <Skeleton height={246} />
              <T accessibilityLiveRegion="polite">Recherche du produit…</T>
            </>
          ) : (
            <CameraPanel onScan={lookup} />
          )}
          <Card>
            <Input
              label="Code-barres"
              keyboardType="number-pad"
              placeholder="8, 12, 13 ou 14 chiffres"
              value={code}
              onChangeText={(value) => {
                setCode(value.replace(/\s/g, ''));
                show('');
              }}
              editable={!busy}
              onSubmitEditing={() => lookup(code)}
            />
            <Feedback error message={error} />
            <Button
              label="Rechercher le produit"
              icon="search"
              secondary
              busy={busy}
              onPress={() => lookup(code)}
            />
            {validBarcode(code) && (
              <Button
                label="Saisir l’étiquette"
                icon="pencil-outline"
                secondary
                disabled={busy}
                onPress={() => {
                  edit(true);
                  show('');
                  top();
                }}
              />
            )}
            <T kind="small" color="muted">
              Recherche via Open Food Facts. Seul le code est envoyé, aucune photo.
            </T>
          </Card>
          <SectionHeader title="Derniers scans" />
          {history.loading ? (
            <Skeleton />
          ) : history.error ? (
            <ErrorState message="Historique indisponible." retry={history.refresh} />
          ) : !history.data.length ? (
            <T color="muted">Tes produits scannés apparaîtront ici.</T>
          ) : (
            <Card>
              {history.data.slice(0, limit).map((item) => (
                <Touch
                  style={row}
                  key={item.barcode}
                  onPress={() => display(item)}
                  disabled={busy}
                  accessibilityLabel={'Ouvrir ' + (item.name || item.barcode)}
                >
                  <Icon
                    name={item.favorite ? 'heart' : 'barcode-outline'}
                    color={item.favorite ? 'goals' : 'primary'}
                  />
                  <View style={{ flex: 1 }}>
                    <T kind="label">{item.name || 'Produit sans nom'}</T>
                    <T kind="small" color="muted">
                      {item.barcode}
                    </T>
                  </View>
                  <Icon name="chevron-forward" color="muted" />
                </Touch>
              ))}
              {limit < history.data.length && (
                <Button secondary label="Voir plus" onPress={() => expand(limit + 10)} />
              )}
            </Card>
          )}
        </>
      )}
    </FeaturePage>
  );
}
