import React, { useId, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Rect, Polyline, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useFitTheme } from '../../context/ThemeContext';
import { T, ProgressBar, row } from '../ui';
import { useTween } from '../ui/motion';
import { useLocale } from '../../i18n';
import { todayUTC } from '../../constants/format';
import { fraction, macroShares, activity } from './values';

export function CircularProgress({ value, target, size = 144, color = 'primary', rings, children }) {
  const { theme } = useFitTheme();
  const progress = useTween(1);
  const data = rings || [{ value, target, color }];
  const mid = size / 2;
  const width = size < 110 ? 6 : size < 150 ? 8 : 10;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        {data.map((item, i) => {
          const radius = mid - width / 2 - 2 - i * (width + 5);
          const length = Math.PI * 2 * radius;
          const ratio = fraction(item.value, item.target) * progress;
          return (
            <React.Fragment key={item.color}>
              <Circle
                cx={mid}
                cy={mid}
                r={radius}
                fill="none"
                stroke={theme[item.color]}
                strokeOpacity={theme.dark ? 0.17 : 0.13}
                strokeWidth={width}
              />
              {ratio > 0 && (
                <Circle
                  cx={mid}
                  cy={mid}
                  r={radius}
                  fill="none"
                  stroke={theme[item.color]}
                  strokeWidth={width}
                  strokeLinecap="round"
                  strokeDasharray={[length, length]}
                  strokeDashoffset={length * (1 - ratio)}
                  transform={`rotate(-90 ${mid} ${mid})`}
                />
              )}
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={{ alignItems: 'center', maxWidth: size - 2 * data.length * (width + 5) }}>{children}</View>
    </View>
  );
}

export function MacroChart({ totals }) {
  const { t, number } = useLocale();
  const { theme } = useFitTheme();
  const [selected, select] = useState(0);
  const progress = useTween(1);
  const shares = macroShares(totals);
  const items = [
    [t('Protéines'), 'protein'],
    [t('Glucides'), 'carbs'],
    [t('Lipides'), 'fat'],
  ];
  const length = 2 * Math.PI * 44;
  return (
    <View style={[row, { gap: 17 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Macronutriment suivant')}
        onPress={() => select((selected + 1) % 3)}
        style={{ width: 106, height: 106, alignItems: 'center', justifyContent: 'center' }}
      >
        <Svg width={106} height={106} style={{ position: 'absolute' }}>
          <Circle r={44} cx={53} cy={53} fill="none" strokeWidth={11} stroke={theme.track} />
          {items.map(
            ([, key], i) =>
              shares[i] > 0 && (
                <Circle
                  key={key}
                  r={44}
                  cx={53}
                  cy={53}
                  fill="none"
                  strokeWidth={selected === i ? 15 : 11}
                  stroke={theme[key]}
                  strokeDasharray={[shares[i] * length * progress, length]}
                  transform={`rotate(${-90 + 360 * shares.slice(0, i).reduce((total, n) => total + n, 0)} 53 53)`}
                />
              ),
          )}
        </Svg>
        <T kind="section">{shares.some(Boolean) ? number(100 * shares[selected], 0) + ' %' : '—'}</T>
        <T kind="small" color={items[selected][1]}>
          {items[selected][0]}
        </T>
      </Pressable>
      <View style={{ flex: 1 }}>
        {items.map(([label, key], i) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === i }}
            onPress={() => select(i)}
            style={{ minHeight: 44, justifyContent: 'center', gap: 5 }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <T kind="label" color={selected === i ? key : 'muted'}>
                {label}
              </T>
              <T kind="label">
                {number(totals[key])} {t('g')}
              </T>
            </View>
            <ProgressBar value={shares[i]} color={key} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Detail({ day }) {
  const { t, dayLabel, number } = useLocale();
  return (
    <View style={{ gap: 2 }}>
      <T kind="label">{dayLabel(day.date)}</T>
      {(day.sleep_minutes != null || day.weight_kg != null) && (
        <T kind="small" color="muted">
          {t('Sommeil')} · {number(day.sleep_minutes)} {t('min')} · {t('Poids')} · {number(day.weight_kg, 2)} {t('kg')}
        </T>
      )}
      <T kind="small" color="muted">
        {day.calories == null ? t('Sans repas') : number(day.calories) + ' ' + t('kcal')} ·{' '}
        {number(day.workouts)} {t('Séances')} · {number(day.water_ml, 0)} {t('ml')}
      </T>
    </View>
  );
}

export function DailyChart({ days, field = 'calories', color = 'primary', weekly = false }) {
  const { t, locale } = useLocale();
  const { theme } = useFitTheme();
  const gradient = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [selected, select] = useState(null);
  const progress = useTween(1);
  const [width, setWidth] = useState(300);
  const count = days.length;
  if (!count) return null;
  const index = selected != null && selected < count ? selected : count - 1;
  const step = width / count;
  const max = Math.max(1, ...days.map((day) => Number(day[field])));
  const line = ['calories', 'weight_kg', 'sleep_minutes'].includes(field);
  const points = days.map((day, i) => ({
    x: step * (i + 0.5),
    y: 118 - (day[field] / max) * 106 * progress,
    day,
  }));
  const labels = count <= 7 ? days : [days[0], days[Math.floor(count / 2)], days.at(-1)];
  const bar = Math.min(26, step * 0.65);
  return (
    <View style={{ gap: 9 }}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height: 132 }}>
        <Svg width="100%" height={132}>
          <Defs>
            <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme[color]} stopOpacity={0.4} />
              <Stop offset="1" stopColor={theme[color]} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[12, 47, 82, 118].map((y) => (
            <Line key={y} x1={0} x2={width} y1={y} y2={y} stroke={theme.border} strokeDasharray="3 4" />
          ))}
          {points.map(({ x, y, day }, i) => {
            const prev = points[i - 1];
            const linked = line && prev && prev.day[field] != null && day[field] != null;
            return (
              <React.Fragment key={day.date}>
                {linked && (
                  <Path
                    d={`M${prev.x},118 L${prev.x},${prev.y} L${x},${y} L${x},118 Z`}
                    fill={`url(#${gradient})`}
                  />
                )}
                {linked && (
                  <Line
                    x1={prev.x}
                    y1={prev.y}
                    x2={x}
                    y2={y}
                    strokeWidth={3}
                    strokeLinecap="round"
                    stroke={theme[color]}
                  />
                )}
                {i === index && (
                  <Line x1={x} x2={x} y1={4} y2={119} stroke={theme[color]} strokeDasharray="4 4" />
                )}
                {day[field] == null ? null : line ? (
                  <Circle
                    cx={x}
                    cy={y}
                    r={i === index ? 5 : count > 30 ? 1.6 : 3.5}
                    fill={theme[color]}
                    stroke={theme.surface}
                    strokeWidth={i === index ? 2 : 0}
                  />
                ) : (
                  day[field] > 0 && (
                    <Rect
                      x={x - bar / 2}
                      y={y}
                      width={bar}
                      height={118 - y}
                      rx={Math.min(bar / 2, 6)}
                      fill={theme[color]}
                      opacity={i === index ? 1 : 0.76}
                    />
                  )
                )}
                {weekly && day.workouts > 0 && <Circle cx={x} cy={128} r={3} fill={theme.fitness} />}
              </React.Fragment>
            );
          })}
        </Svg>
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel={t('Jour du graphique')}
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={index + 1}
          aria-valuetext={days[index].date}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) =>
            select(
              Math.min(count - 1, Math.max(0, index + (nativeEvent.actionName === 'increment' ? 1 : -1))),
            )
          }
          onPress={(event) =>
            select(
              Math.max(
                0,
                Math.min(
                  count - 1,
                  Math.floor((event.nativeEvent.locationX ?? event.nativeEvent.offsetX ?? 0) / step),
                ),
              ),
            )
          }
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
        />
      </View>
      <View style={{ direction: 'ltr', flexDirection: 'row', justifyContent: 'space-between' }}>
        {labels.map((day) => (
          <T
            key={day.date}
            kind="small"
            color={day.date === todayUTC() ? color : 'muted'}
            style={count <= 7 ? { flex: 1, textAlign: 'center' } : null}
          >
            {new Intl.DateTimeFormat(locale, {
              timeZone: 'UTC',
              ...(count <= 7 ? { weekday: 'narrow' } : { day: 'numeric', month: 'numeric' }),
            }).format(new Date(day.date))}
          </T>
        ))}
      </View>
      <Detail day={days[index]} />
    </View>
  );
}

export function ActivityHeatmap({ days }) {
  const { locale, dayLabel, number } = useLocale();
  const { theme } = useFitTheme();
  const [date, select] = useState(null);
  const day = days.find((item) => item.date === date) || days.at(-1);
  const offset = (new Date(days[0].date).getUTCDay() + 6) % 7;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 7 }, (_, i) =>
          new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' }).format(
            new Date(Date.UTC(2024, 0, 1 + i)),
          ),
        ).map((letter, i) => (
          <T key={i} kind="small" color="muted" style={{ width: '14.28%', textAlign: 'center' }}>
            {letter}
          </T>
        ))}
        <View style={{ width: 14.28 * offset + '%' }} />
        {days.map((item) => (
          <Pressable
            key={item.date}
            accessibilityRole="button"
            accessibilityLabel={dayLabel(item.date)}
            onPress={() => select(item.date)}
            style={{ width: '14.28%', padding: 3 }}
          >
            <View
              style={{
                paddingVertical: 8,
                borderRadius: 9,
                backgroundColor: activity(item)
                  ? theme.primary + ['', '30', '59', '97'][activity(item)]
                  : theme.surfaceAlt,
                borderColor: day === item ? theme.text : 'transparent',
                borderWidth: 1,
              }}
            >
              <T kind="label" style={{ textAlign: 'center' }}>
                {number(item.date.slice(-2))}
              </T>
            </View>
          </Pressable>
        ))}
      </View>
      <Detail day={day} />
    </View>
  );
}

export function WeightChart({ entries }) {
  const { t, dayLabel, number } = useLocale();
  const { theme } = useFitTheme();
  const [active, select] = useState(null);
  const [width, setWidth] = useState(320);
  const sorted = [...entries].reverse();
  if (sorted.length < 2)
    return (
      <T color="muted" kind="small">
        {t('Deux mesures sont nécessaires pour afficher une évolution.')}
      </T>
    );
  const values = sorted.map((item) => Number(item.weight_kg));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const start = Date.parse(sorted[0].date);
  const span = Date.parse(sorted.at(-1).date) - start;
  const points = sorted.map((item, i) => [
    12 + ((Date.parse(item.date) - start) / span) * 296,
    max === min ? 65 : 10 + ((max - values[i]) / (max - min)) * 105,
  ]);
  const selected = sorted.find((item) => item.id === active) || sorted.at(-1);
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <Svg width="100%" height={130} viewBox="0 0 320 130" preserveAspectRatio="none">
          <Polyline
            points={points.map((point) => point.join(',')).join(' ')}
            fill="none"
            stroke={theme.primary}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          {points.map(([x, y], i) => (
            <Circle
              key={sorted[i].id}
              cx={x}
              cy={y}
              r={selected === sorted[i] ? 6 : 4}
              fill={theme.primary}
            />
          ))}
        </Svg>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Sélectionner une mesure')}
          style={{ position: 'absolute', top: 0, left: 0, bottom: 0, right: 0 }}
          onPress={(event) => {
            const x = ((event.nativeEvent.locationX ?? event.nativeEvent.offsetX ?? 0) * 320) / width;
            const nearest = points.reduce(
              (best, [point], i) => (Math.abs(point - x) < Math.abs(points[best][0] - x) ? i : best),
              0,
            );
            select(sorted[nearest].id);
          }}
        />
      </View>
      <T kind="label">
        {dayLabel(selected.date)} · {number(selected.weight_kg, 2)} {t('kg')}
      </T>
    </View>
  );
}
