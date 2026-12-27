import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Modal,
  ScrollView,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from 'expo-router';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { Chip, IconButton, T, row } from '../ui';
import { useFitTheme } from '../../context/ThemeContext';
import { useLocale } from '../../i18n';
import { groups } from '../../screens/workouts/workoutValues';
import { paintFor, pickGroup, renderMesh } from './mesh';

import FlatPose from './FlatPose';
import { movements } from './motions';
import {
  dragCamera,
  dragIntent,
  initialCamera,
  orbit,
  padZoom,
  phaseIndex,
  speedOptions,
  stepPhase,
  tick,
} from './player';
const reset = initialCamera();
const controls = { backgroundColor: '#242F4A', borderRadius: 22 };
const gripColor = '#DDE6FF';
const bodyHeight = 240;
const noSecondary = [];
const backGroups = ['Back', 'Triceps'];
const frontGroups = ['Chest', 'Core', 'Biceps'];

function defaultCamera(group) {
  return backGroups.includes(group) ? { ...reset, yaw: Math.PI } : reset;
}

// RN Views only. Remains interactive if rendering the projected mesh fails.
function Diagram({ rear, muscle, secondary, onSelect }) {
  const { t } = useLocale();
  const blocks = [
    ['', 48, 0, 24, 30],
    [rear ? 'Back' : 'Chest', 36, 31, 48, 31],
    [rear ? 'Back' : 'Core', 40, 63, 40, 35],
    ['Legs', 37, 99, 46, 18],
  ];
  for (const left of [true, false]) {
    blocks.push(
      ['Shoulders', left ? 15 : 85, 34, 20, 20],
      [rear ? 'Triceps' : 'Biceps', left ? 14 : 90, 55, 16, 30],
      ['Arms', left ? 10 : 96, 86, 14, 38],
      ['Legs', left ? 34 : 62, 116, 24, 49],
      ['Legs', left ? 37 : 65, 166, 18, 50],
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
            position: 'absolute',
            top,
            left,
            width,
            height,
            borderRadius: 8,
            backgroundColor: paintFor(group, muscle, secondary)[4],
          }}
        />
      ))}
    </View>
  );
}

class MeshBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Claim a horizontal drag only after the direction is known. Vertical swipes
// stay with the enclosing sheet/list. Coalesce multiple touch samples per frame.
function createResponder() {
  let projection,
    start,
    frame,
    next,
    active = false;
  function finish() {
    if (frame != null) cancelAnimationFrame(frame);
    frame = null;
    if (active) projection.onDrag(false);
    active = false;
  }
  const handlers = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) =>
      ['rotate', 'pan'].includes(dragIntent(g.dx, g.dy, projection.pan)),
    onPanResponderGrant: () => {
      start = projection.camera;
      active = true;
      projection.onDrag(true);
    },
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderMove: (_, g) => {
      next = dragCamera(start, g.dx, g.dy, projection.size, projection.pan);
      if (frame == null)
        frame = requestAnimationFrame(() => {
          frame = null;
          projection.setCamera(next);
        });
    },
    onPanResponderRelease: (_, g) => {
      projection.setCamera(dragCamera(start, g.dx, g.dy, projection.size, projection.pan));
      finish();
    },
    onPanResponderTerminate: finish,
  });
  return {
    panHandlers: handlers.panHandlers,
    update(value) {
      projection = value;
    },
    finish,
  };
}

function Figure({ camera, setCamera, height, muscle, secondary, onSelect, pan, motion, phase, onDrag }) {
  const [responder] = useState(createResponder);
  const [width, setWidth] = useState(height);
  const size = Math.min(width || height, height);
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const { paths, visible } = useMemo(
    () => renderMesh({ ...camera, motion, phase }, muscle, secondary, !!onSelect),
    [camera, motion, phase, muscle, secondary, onSelect],
  );
  React.useLayoutEffect(() => {
    responder.update({ camera, setCamera, size, pan, onDrag });
  }, [responder, camera, setCamera, size, pan, onDrag]);
  useEffect(() => responder.finish, [responder]);
  function select({ nativeEvent }) {
    if (!onSelect) return;
    const k = bodyHeight / size;
    const picked = pickGroup(
      visible,
      120 + (nativeEvent.locationX - width / 2) * k,
      120 + (nativeEvent.locationY - height / 2) * k,
    );
    if (picked) onSelect(picked);
  }
  return (
    <View
      {...responder.panHandlers}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      testID="anatomy-stage"
      style={[
        StyleSheet.absoluteFill,
        Platform.OS === 'web' && { touchAction: pan ? 'none' : 'pan-y', cursor: 'grab', userSelect: 'none' },
      ]}
    >
      <Pressable accessible={false} onPress={select} style={StyleSheet.absoluteFill}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg viewBox="0 0 240 240" width="100%" height="100%">
            <Defs>
              <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor="#6746CE" stopOpacity={0.58} />
                <Stop offset="100%" stopColor="#11172A" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={120} cy={120} r={120} fill={`url(#${id})`} />
            <Circle
              cx={120}
              cy={120}
              r={89}
              stroke="#8492FFC0"
              strokeWidth={0.4}
              strokeDasharray="2 4"
              fill="none"
            />
            <Ellipse
              cx={120}
              cy={motion ? 224 : 229}
              rx={57}
              ry={8}
              fill="#00D9FF0A"
              stroke="#00D9FF70"
              strokeWidth={0.7}
            />
            <Ellipse cx={120} cy={motion ? 224 : 229} rx={42} ry={5} fill="#00D9FF18" />
            {paths.map(({ key, path, fill }) => (
              <Path key={key} d={path} stroke={fill} strokeWidth={0.42} fill={fill} />
            ))}
          </Svg>
        </View>
      </Pressable>
    </View>
  );
}
const anatomyLabels = {
  ...groups,
  Quads: 'Quadriceps',
  Glutes: 'Fessiers',
  Hamstrings: 'Ischio-jambiers',
  Calves: 'Mollets',
  Obliques: 'Obliques',
};

function Stage({ start, record, playing, loop, speed, clip, flat, rear, failed, onFail, ...figure }) {
  const [phase, setPhase] = useState(start);
  const [width, setWidth] = useState(figure.height);
  const cursor = useRef(start);
  const focused = useIsFocused();
  const { reducedMotion } = useFitTheme();
  useEffect(() => {
    if (!playing || !focused || reducedMotion || !clip) return;
    let frame, previous;
    function step(now) {
      const dt = now - (previous ?? now);
      previous ??= now;
      if (dt >= 1000 / 30 - 1) {
        previous = now;
        const next = tick(cursor.current, dt, clip.ms, speed, loop);
        cursor.current = next;
        setPhase(next);
        record(next);
        if (next === 1) return;
      }
      frame = requestAnimationFrame(step);
    }
    function sync(state) {
      if (frame != null) cancelAnimationFrame(frame);
      previous = undefined;
      if (state === 'active') frame = requestAnimationFrame(step);
    }
    const subscription = AppState.addEventListener('change', sync);
    sync(AppState.currentState);
    return () => {
      subscription.remove();
      if (frame != null) cancelAnimationFrame(frame);
    };
  }, [playing, focused, reducedMotion, speed, loop, clip, record]);
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: figure.height, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}
    >
      {flat || failed ? (
        clip ? (
          <FlatPose motion={figure.motion} phase={phase} size={Math.min(width, figure.height)} rear={rear} />
        ) : (
          <Diagram {...figure} rear={rear} />
        )
      ) : (
        <MeshBoundary onFail={onFail}>
          <Figure {...figure} phase={phase} />
        </MeshBoundary>
      )}
    </View>
  );
}

const noop = () => {};
export default function BodyMap({ muscle, secondary = noSecondary, onSelect, motion, title, onDrag = noop }) {
  const clip = movements[motion];
  const { t, number } = useLocale();
  const { reducedMotion } = useFitTheme();
  const { width, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const home = () => (clip ? initialCamera(clip.view) : defaultCamera(muscle));
  const [view, setView] = useState(() => ({ group: muscle, camera: home() }));
  const hidden = Math.cos(view.camera.yaw) < 0 ? frontGroups : backGroups;
  const camera = view.group !== muscle && hidden.includes(muscle) ? home() : view.camera;
  const setCamera = (next) => setView({ group: muscle, camera: next });
  const [pan, setPan] = useState(false);
  const [flat, setFlat] = useState(false);
  const [failed, setFailed] = useState(false);
  const [full, setFull] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [playing, play] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const [index, setIndex] = useState(0);
  const [seek, setSeek] = useState({ phase: 0, id: 0 });
  const setStart = (phase) => setSeek((old) => ({ phase, id: old.id + 1 }));
  const position = useRef(0);
  const count = clip?.phases.length || 1;
  const record = React.useCallback(
    (next) => {
      const before = phaseIndex(position.current, count),
        after = phaseIndex(next, count);
      position.current = next;
      if (after !== before) setIndex(after);
      if (next === 1) play(false);
    },
    [count],
  );
  const isFlat = flat || failed;
  const rear = Math.cos(camera.yaw) < 0;
  const height = full
    ? Math.max(200, windowHeight - insets.top - insets.bottom - (clip ? (reducedMotion ? 300 : 376) : 168))
    : width >= 768
      ? 348
      : Math.min(276, Math.max(200, windowHeight - 350));
  const zoomed = camera.zoom > 1;
  const angle = Math.round((camera.yaw / orbit) * 360) % 360;
  function drag(value) {
    setDragging(value);
    onDrag(value);
  }
  function zoom(by) {
    const next = padZoom(camera, camera.zoom + by);
    setCamera(next);
    if (next.zoom === 1) setPan(false);
  }
  function changePhase(by) {
    play(false);
    const next = stepPhase(position.current, count, by);
    record(next);
    setStart(next);
  }
  function toggleFull() {
    if (dragging) return;
    setStart(position.current);
    setFull(!full);
  }
  function togglePlay() {
    if (position.current === 1) {
      record(0);
      setStart(0);
    }
    play(!playing);
  }
  function button(icon, label, action, disabled = false, active = false) {
    return (
      <IconButton
        style={[controls, active && { backgroundColor: '#AAFF45' }]}
        color={active ? '#11172A' : gripColor}
        icon={icon}
        label={t(label)}
        onPress={action}
        disabled={disabled}
      />
    );
  }
  const list = (arr) => arr.map((group) => t(anatomyLabels[group] || group)).join(' · ');
  const panel = (
    <View
      style={{
        gap: 7,
        paddingVertical: 10,
        borderRadius: 22,
        backgroundColor: '#11172A',
        overflow: 'hidden',
      }}
    >
      <View style={[row, { paddingHorizontal: 10, gap: 6 }]}>
        <View style={{ flex: 1 }}>
          <T kind="eyebrow" color="#00D9FF">
            {full && title ? title : t(isFlat ? 'Schéma 2D' : 'Anatomie 3D')}
          </T>
          <T kind="label" color="#F6F8FF">
            {clip
              ? t('Phase {n} sur {count}', { n: number(index + 1), count: number(count) })
              : t(groups[muscle] || 'Corps entier')}
          </T>
        </View>
        {!failed && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(flat ? 'Anatomie 3D' : 'Schéma 2D')}
            style={[controls, { padding: 12 }]}
            onPress={() => {
              setFlat(!flat);
              setPan(false);
            }}
          >
            <T kind="label" color={gripColor}>
              {flat ? '3D' : '2D'}
            </T>
          </Pressable>
        )}
        <IconButton
          style={controls}
          color={gripColor}
          icon={full ? 'contract-outline' : 'expand-outline'}
          label={t(full ? 'Quitter le plein écran' : 'Plein écran')}
          onPress={toggleFull}
        />
      </View>
      <View>
        <Stage
          key={seek.id}
          start={seek.phase}
          {...{
            record,
            playing,
            loop,
            speed,
            clip,
            flat,
            rear,
            failed,
            camera,
            setCamera,
            height,
            muscle,
            secondary,
            onSelect,
            pan,
            motion,
          }}
          onDrag={drag}
          onFail={() => setFailed(true)}
        />
        {!isFlat && (
          <T kind="small" color={gripColor} style={{ position: 'absolute', bottom: 0, end: 10 }}>
            {number(angle)}° · {number(camera.zoom, 1)}×
          </T>
        )}
      </View>
      <View style={[row, { justifyContent: 'center', gap: 4, flexWrap: 'wrap', paddingHorizontal: 4 }]}>
        {button('swap-horizontal', rear ? 'Vue avant' : 'Vue arrière', () => {
          setCamera(initialCamera(rear ? 0 : 180));
          setPan(false);
        })}
        {!isFlat && (
          <>
            {button('refresh', 'Recentrer', () => {
              setCamera(home());
              setPan(false);
            })}
            {button('remove', 'Réduire', () => zoom(-0.5), !zoomed)}
            {button('add', 'Agrandir', () => zoom(0.5), camera.zoom >= 3)}
            {zoomed &&
              button(pan ? 'sync' : 'move', pan ? 'Rotation' : 'Déplacer', () => setPan(!pan), false, pan)}
          </>
        )}
      </View>
      {!isFlat && (
        <T kind="small" color={gripColor} style={{ textAlign: 'center' }}>
          {t(pan ? 'Glisse pour déplacer' : 'Glisse pour pivoter')}
          {onSelect && ' · ' + t('Touche un muscle')}
        </T>
      )}
      {clip && (
        <>
          <View style={[row, { gap: 4, paddingHorizontal: 12 }]}>
            {clip.phases.map((_, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: i === index ? '#AAFF45' : '#38405E',
                }}
              />
            ))}
          </View>
          <View style={[row, { paddingHorizontal: 8, gap: 6 }]}>
            <IconButton
              style={controls}
              color={gripColor}
              icon="play-skip-back"
              label={t('Phase précédente')}
              onPress={() => changePhase(-1)}
            />
            <T kind="label" color="#FFFFFF" style={{ flex: 1, textAlign: 'center' }}>
              {t(clip.phases[index])}
            </T>
            <IconButton
              style={controls}
              color={gripColor}
              icon="play-skip-forward"
              label={t('Phase suivante')}
              onPress={() => changePhase(1)}
            />
          </View>
          {reducedMotion ? (
            <T kind="small" style={{ paddingHorizontal: 14 }} color={gripColor}>
              {t('Animations réduites · utilise les phases.')}
            </T>
          ) : (
            <>
              <View
                style={[row, { gap: 8, justifyContent: 'center', paddingHorizontal: 8, flexWrap: 'wrap' }]}
              >
                <Chip
                  icon={playing ? 'pause' : 'play'}
                  active
                  accent="fitness"
                  label={t(playing ? 'Pause' : 'Démonstration')}
                  onPress={togglePlay}
                />
                {button(
                  'repeat',
                  loop ? 'Désactiver la répétition' : 'Activer la répétition',
                  () => setLoop(!loop),
                  false,
                  loop,
                )}
              </View>
              <View style={[row, { gap: 6, justifyContent: 'center', flexWrap: 'wrap' }]}>
                {speedOptions.map((rate) => (
                  <Pressable
                    key={rate}
                    accessibilityRole="button"
                    accessibilityState={{ selected: rate === speed }}
                    accessibilityLabel={t('Vitesse {rate}×', { rate: number(rate, 1) })}
                    onPress={() => setSpeed(rate)}
                    style={[
                      controls,
                      {
                        minHeight: 44,
                        minWidth: 56,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: speed === rate ? '#7045C5' : '#242F4A',
                      },
                    ]}
                  >
                    <T kind="label" color="#FFFFFF">
                      {number(rate, 1)}×
                    </T>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          <View style={{ gap: 3, paddingHorizontal: 14 }}>
            <T kind="small" color="#AAFF45">
              {t('Cible')} · {list(clip.primary)}
            </T>
            <T kind="small" color="#00D9FF">
              {t('En appui')} · {list(clip.secondary)}
            </T>
          </View>
        </>
      )}
    </View>
  );
  return full ? (
    <Modal visible onRequestClose={toggleFull} supportedOrientations={['portrait', 'landscape']}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#11172A' }}>
        <ScrollView
          scrollEnabled={!dragging}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        >
          {panel}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  ) : (
    panel
  );
}
