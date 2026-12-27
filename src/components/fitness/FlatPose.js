import React from 'react';
import { View } from 'react-native';
import { poseAt, movements } from './motions';
import { projection, framing } from './projection';
import { offset, rad } from './skeleton';
import { paintFor } from './mesh';

// Native views only, including on Web. This path does not require SVG, a mesh or GPU support.
export default function FlatPose({ motion, phase, size, rear }) {
  const clip = movements[motion],
    p = poseAt(motion, phase);
  const project = projection(motion, { yaw: rad(clip.view) + (rear !== clip.view > 90 ? Math.PI : 0) }, true);
  const scale = size / 240,
    thickness = framing(motion).scale * scale;
  const lines = [];
  const line = (a, b, width, group, color) => {
    const v = project(...a),
      w = project(...b);
    const dx = (w.x - v.x) * scale,
      dy = (w.y - v.y) * scale;
    const h = Math.max(1, width * thickness),
      length = Math.hypot(dx, dy) + h;
    lines.push(
      <View
        key={lines.length}
        style={{
          position: 'absolute',
          width: length,
          height: h,
          borderRadius: h / 2,
          left: ((v.x + w.x) * scale - length) / 2,
          top: ((v.y + w.y) * scale - h) / 2,
          transform: [{ rotate: Math.atan2(dy, dx) + 'rad' }],
          zIndex: Math.round((v.z + w.z) / 2) + 160,
          backgroundColor: color || paintFor(group, clip.primary, clip.secondary)[4],
        }}
      />,
    );
  };
  for (const item of p.props) line(item.a, item.b, item.r * 1.7, '', '#8877E7');
  line(p.hips, p.waist, 27, clip.primary.includes('Obliques') ? 'Obliques' : 'Core');
  line(p.waist, p.neck, 33, clip.primary.includes('Back') ? 'Back' : 'Chest');
  line(p.neck, offset(p.neck, p.headUp || p.chest, 30), 11, '');
  line(offset(p.neck, p.headUp || p.chest, 30), offset(p.neck, p.headUp || p.chest, 37), 20, '');
  for (const l of p.limbs) {
    line(l.shoulder, p.neck, 14, 'Shoulders');
    line(l.shoulder, l.elbow, 13, clip.primary.includes('Triceps') ? 'Triceps' : 'Biceps');
    line(l.elbow, l.hand, 10, 'Arms');
    line(p.hips, l.hip, 21, 'Glutes');
    line(l.hip, l.knee, 19, clip.primary.includes('Hamstrings') ? 'Hamstrings' : 'Quads');
    line(l.knee, l.ankle, 13, 'Calves');
    line(l.ankle, l.toe, 9, '');
  }
  return <View style={{ width: size, height: size, direction: 'ltr' }}>{lines}</View>;
}
