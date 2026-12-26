import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from 'expo-router';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { Chip, IconButton, T, row } from '../ui';
import { useFitTheme } from '../../context/ThemeContext';
import { useLocale } from '../../i18n';
import { groups } from '../../screens/workouts/workoutValues';
import { paintFor, pickGroup, poses, renderMesh } from './mesh';

const reset = { yaw: 0, zoom: 1, panX: 0, panY: 0 };
const orbit = 2 * Math.PI;
const limit = (value, bound) => Math.max(-bound, Math.min(bound, value));
const controls = { backgroundColor: '#242F4A', borderRadius: 22 };
const gripColor = '#DDE6FF';
const bodyHeight = 240;
const noSecondary = [];
const backGroups = ['Back', 'Triceps'];
const frontGroups = ['Chest', 'Core', 'Biceps'];

function defaultCamera(group) {
  return backGroups.includes(group) ? { ...reset, yaw: Math.PI } : reset;
}

function padZoom(camera, zoom) {
  const factor = Math.max(1, Math.min(3, zoom));
  const offset = (factor - 1) * 110;
  return { ...camera, zoom: factor, panX: limit(camera.panX, offset), panY: limit(camera.panY, offset) };
}

// RN Views only. Remains interactive if rendering the projected mesh fails.
function Diagram({ rear, muscle, secondary, onSelect }) {
  const { t } = useLocale();
  const blocks = [
    ['', 48, 0, 24, 30], [rear ? 'Back' : 'Chest', 36, 31, 48, 31],
    [rear ? 'Back' : 'Core', 40, 63, 40, 35], ['Legs', 37, 99, 46, 18],
  ];
  for (const left of [true, false]) {
    blocks.push(
      ['Shoulders', left ? 15 : 85, 34, 20, 20],
      [rear ? 'Triceps' : 'Biceps', left ? 14 : 90, 55, 16, 30],
      ['Arms', left ? 10 : 96, 86, 14, 38],
      ['Legs', left ? 34 : 62, 116, 24, 49], ['Legs', left ? 37 : 65, 166, 18, 50],
    );
  }
  return (
    <View style={{ width: 120, height: 216, direction: 'ltr' }}>
      {blocks.map(([group, left, top, width, height], key) => (
        <Pressable
          key={key}
          disabled={!group || !onSelect}
          accessibilityRole="button"
          accessibilityLabel={t(groups[group] || 'Corps entier')}
          onPress={() => onSelect(group)}
          style={{
            position: 'absolute', top, left, width, height, borderRadius: 8,
            backgroundColor: paintFor(group, muscle, secondary)[4],
          }}
        />
      ))}
    </View>
  );
}

class MeshBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// Keep a single responder for the entire gesture, even while projection updates.
function createResponder() {
  let projection;
  let start;
  let moving;
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      start = projection.camera;
      moving = false;
    },
    onPanResponderMove: (_, { dx, dy }) => {
      if (!moving && Math.hypot(dx, dy) < 4) return;
      moving = true;
      const { scale, pan, setCamera } = projection;
      if (pan) {
        setCamera(padZoom({ ...start, panX: start.panX + dx * scale, panY: start.panY + dy * scale }, start.zoom));
      } else {
        setCamera({ ...start, yaw: (start.yaw + dx * scale * orbit / bodyHeight) % orbit });
      }
    },
    onPanResponderRelease: ({ nativeEvent }) => {
      const { onSelect, visible, scale, width, height } = projection;
      if (moving || !onSelect) return;
      const x = (nativeEvent.locationX - width / 2) * scale + 120;
      const y = (nativeEvent.locationY - height / 2) * scale + 120;
      const picked = pickGroup(visible, x, y);
      if (picked) onSelect(picked);
    },
  });
  return { panHandlers: responder.panHandlers, update(next) { projection = next; } };
}

function Figure({ camera, setCamera, height, muscle, secondary, onSelect, pan, motion, hammer, playing }) {
  const [phase, setPhase] = useState(0);
  const elapsed = useRef(0);
  const focused = useIsFocused();
  const { reducedMotion } = useFitTheme();
  const [responder] = useState(createResponder);
  const [width, setWidth] = useState(height);
  const scale = bodyHeight / Math.min(width || height, height);
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  useEffect(() => {
    if (!playing || !focused || reducedMotion) return;
    let frame;
    let start;
    let previous = -Infinity;
    function step(now) {
      start ??= now - elapsed.current;
      if (now - previous >= 1000 / 30 - 1) {
        elapsed.current = (now - start) % 3200;
        setPhase(elapsed.current / 3200);
        previous = now;
      }
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, focused, reducedMotion]);
  const { paths, visible } = useMemo(
    () => renderMesh({ ...camera, motion, hammer, phase }, muscle, secondary),
    [camera, motion, hammer, phase, muscle, secondary],
  );
  React.useLayoutEffect(() => {
    responder.update({ camera, setCamera, visible, width, height, scale, pan, onSelect });
  }, [camera, setCamera, visible, width, height, scale, pan, onSelect, responder]);

  return (
    <View
      {...responder.panHandlers}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[StyleSheet.absoluteFill, Platform.OS === 'web' && { touchAction: 'none', cursor: 'grab' }]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg viewBox="0 0 240 240" width="100%" height="100%">
          <Defs>
            <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#6746CE" stopOpacity={0.58} />
              <Stop offset="100%" stopColor="#11172A" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={120} cy={120} r={120} fill={`url(#${id})`} />
          <Circle cx={120} cy={120} r={89} stroke="#8492FFC0" strokeWidth={0.4} strokeDasharray="2 4" fill="none" />
          <Ellipse cx={120} cy={229} rx={57} ry={8} fill="#00D9FF0A" stroke="#00D9FF70" strokeWidth={0.7} />
          <Ellipse cx={120} cy={229} rx={42} ry={5} fill="#00D9FF18" />
          {paths.map(({ key, path, fill }) => (
            <Path key={key} d={path} stroke={fill} strokeWidth={0.42} fill={fill} />
          ))}
        </Svg>
      </View>
    </View>
  );
}

export default function BodyMap({ muscle, secondary = noSecondary, onSelect, motion, hammer }) {
  const { t, number } = useLocale();
  const { reducedMotion } = useFitTheme();
  const { width } = useWindowDimensions();
  const [view, setView] = useState(() => ({ group: muscle, camera: defaultCamera(muscle) }));
  // Show a newly selected group even when the previous view faces the other side.
  const hidden = Math.cos(view.camera.yaw) < 0 ? frontGroups : backGroups;
  const camera = view.group !== muscle && hidden.includes(muscle)
    ? defaultCamera(muscle) : view.camera;
  function setCamera(next) {
    setView({ group: muscle, camera: next });
  }
  const [pan, setPan] = useState(false);
  const [flat, setFlat] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const isFlat = flat || failed;
  const rear = Math.cos(camera.yaw) < 0;
  const height = width >= 768 ? 348 : 276;
  const angle = Math.round((camera.yaw / orbit + 1) * 360) % 360;
  const canPlay = poses.includes(motion) && !isFlat && !reducedMotion;
  function flip() {
    setCamera({ ...reset, yaw: rear ? 0 : Math.PI });
    setPan(false);
  }
  function zoom(delta) {
    const next = padZoom(camera, camera.zoom + delta);
    setCamera(next);
    if (next.zoom <= 1) setPan(false);
  }
  return (
    <View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: '#11172A', paddingVertical: 12 }}>
      <View style={[row, { paddingHorizontal: 14 }]}>
        <View style={{ flex: 1, gap: 3 }}>
          <T kind="eyebrow" color="#00D9FF">{isFlat ? t('Schéma 2D') : t('Anatomie 3D')}</T>
          <T kind="section" color="#F6F8FF">{t(groups[muscle] || 'Corps entier')}</T>
        </View>
        {!isFlat && <T color={gripColor} kind="label">{number(angle)}°</T>}
        {!failed && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={flat ? t('Anatomie 3D') : t('Schéma 2D')}
            style={[controls, { paddingHorizontal: 15, paddingVertical: 12 }]}
            onPress={() => { setFlat(!flat); setPlaying(false); }}
          >
            <T kind="label" color={gripColor}>{flat ? '3D' : '2D'}</T>
          </Pressable>
        )}
      </View>
      <View style={{ height, justifyContent: 'center', alignItems: 'center' }}>
        {isFlat ? (
          <Diagram rear={rear} muscle={muscle} secondary={secondary} onSelect={onSelect} />
        ) : (
          <MeshBoundary onFail={() => setFailed(true)}>
            <Figure {...{ camera, setCamera, height, muscle, secondary, onSelect, motion, hammer, playing }} pan={pan && camera.zoom > 1} />
          </MeshBoundary>
        )}
        <View style={{ position: 'absolute', start: 8, gap: 10 }}>
          <IconButton style={controls} color={gripColor} icon="swap-horizontal" label={rear ? t('Vue avant') : t('Vue arrière')} onPress={flip} />
          {!isFlat && <IconButton style={controls} color={gripColor} icon="refresh" label={t('Recentrer')} onPress={() => { setCamera(defaultCamera(muscle)); setPan(false); }} />}
        </View>
        {!isFlat && (
          <View style={{ position: 'absolute', end: 8, gap: 10 }}>
            <IconButton style={controls} color={gripColor} icon="add" label={t('Agrandir')} onPress={() => zoom(0.5)} disabled={camera.zoom >= 3} />
            <IconButton style={controls} color={gripColor} icon="remove" label={t('Réduire')} onPress={() => zoom(-0.5)} disabled={camera.zoom <= 1} />
            {camera.zoom > 1 && (
              <IconButton style={controls} color={pan ? '#AAFF45' : gripColor} icon={pan ? 'sync' : 'move'} label={pan ? t('Rotation') : t('Déplacer')} onPress={() => setPan(!pan)} />
            )}
          </View>
        )}
      </View>
      <View style={{ gap: 9, alignItems: 'center', paddingHorizontal: 12 }}>
        <T kind="small" color={gripColor} style={{ textAlign: 'center' }}>
          {isFlat ? (rear ? t('Vue arrière') : t('Vue avant')) : pan && camera.zoom > 1 ? t('Glisse pour déplacer') : t('Glisse pour pivoter')}
          {onSelect && ' · ' + t('Touche un muscle')}
        </T>
        {secondary.length > 0 && (
          <T kind="label" color="#00D9FF" style={{ textAlign: 'center' }}>
            {t('En appui')} · {secondary.map(key => t(groups[key] || key)).join(' · ')}
          </T>
        )}
        {canPlay && (
          <Chip
            icon={playing ? 'pause' : 'play'}
            active={playing}
            accent="fitness"
            label={playing ? t('Pause') : t('Démonstration')}
            onPress={() => {
              if (!playing) {
                setCamera({ ...reset, zoom: motion === 'lateral_raise' ? 0.8 : 1, yaw: motion === 'lateral_raise' ? 0 : 0.92 });
                setPan(false);
              }
              setPlaying(!playing);
            }}
          />
        )}
      </View>
    </View>
  );
}
