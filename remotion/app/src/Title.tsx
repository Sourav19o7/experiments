import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const Title: React.FC<{title: string}> = ({title}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const words = title.split(/\s+/).filter(Boolean);
  const fadeOut = interpolate(frame, [durationInFrames - 20, durationInFrames - 1], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const bar = spring({frame: frame - 25, fps, config: {damping: 200}});

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(${120 + frame / 2}deg, #0f172a, #1e3a8a 60%, #0e7490)`,
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: 'Helvetica, Arial, sans-serif',
        opacity: fadeOut,
      }}
    >
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 22px', maxWidth: 1080}}>
        {words.map((word, i) => {
          const enter = spring({frame: frame - i * 4, fps, config: {damping: 14}});
          return (
            <span
              key={i}
              style={{
                color: 'white',
                fontSize: 84,
                fontWeight: 700,
                display: 'inline-block',
                opacity: Math.min(1, enter),
                transform: `translateY(${(1 - enter) * 80}px)`,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
      <div style={{height: 10, width: 520 * bar, marginTop: 36, borderRadius: 5, background: '#22d3ee'}} />
    </AbsoluteFill>
  );
};
