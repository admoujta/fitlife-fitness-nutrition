import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

// Original side views, in pairs. Each path follows the joints from proximal to distal.
const positions = {
  'Push-up': [
    [112, 26, 'M100 31 L66 45', 'M66 45 L16 66 L20 72', 'M100 31 L100 51 L100 71 L108 71'],
    [112, 49, 'M100 51 L65 56', 'M65 56 L16 66 L20 72', 'M100 51 L81 51 L89 71 L98 71'],
  ],
  'Glute Bridge': [
    [17, 64, 'M30 65 L66 65', 'M66 65 L90 40 L104 70 L114 70', 'M30 66 L48 70 L68 71'],
    [17, 64, 'M30 65 L61 46', 'M61 46 L91 29 L104 70 L114 70', 'M30 66 L48 70 L68 71'],
  ],
  Crunch: [
    [17, 64, 'M30 65 L66 65', 'M66 65 L90 40 L104 70 L114 70', 'M30 62 L48 56 L68 50'],
    [27, 40, 'M36 50 Q48 62 66 65', 'M66 65 L90 40 L104 70 L114 70', 'M36 50 L55 46 L75 42'],
  ],
  'Bird-dog': [
    [99, 20, 'M86 26 L49 26', 'M49 26 L49 68 L12 68', 'M86 26 L86 47 L86 71 L94 71'],
    [100, 20, 'M86 26 L49 26', 'M49 26 L26 25 L5 24', 'M86 26 L106 27 L126 28'],
  ],
};

export default function MovementGuide({ name, label }) {
  const pair = positions[name];
  if (!pair) return null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}
      style={{ backgroundColor: '#111B33', borderRadius: 18, aspectRatio: 3.1, width: '100%' }}>
      <Svg width="100%" height="100%" viewBox="0 0 308 96">
        {pair.map(([x, y, trunk, legs, arms], i) => (
          <G key={i} transform={`translate(${i ? 169 : 9},7)`} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M5 76 H124" stroke="#405174" strokeWidth={2} />
            {i === 1 && name === 'Bird-dog' && (
              <Path d="M49 26 L49 68 L12 68 M86 26 V71 H94" stroke="#7485B7" strokeWidth={7} fill="none" />
            )}
            <Path d={legs} stroke="#A8B9FF" strokeWidth={8} fill="none" />
            <Path d={trunk} stroke="#9476FF" strokeWidth={14} fill="none" />
            <Circle cx={x} cy={y} r={8} fill="#E6E9FF" />
            <Path d={arms} stroke="#B9FF46" strokeWidth={6} fill="none" />
          </G>
        ))}
        <Path d="M146 47 H161 M155 41 L161 47 L155 53" stroke="#D6DDF5" strokeWidth={2.4}
          strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}
