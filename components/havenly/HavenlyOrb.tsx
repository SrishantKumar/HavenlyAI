import React, { useEffect, useRef, useCallback, useId } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  TouchableWithoutFeedback,
  Easing,
} from 'react-native';
import Svg, { Circle, Ellipse, Path, Defs, RadialGradient, Stop, LinearGradient } from 'react-native-svg';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withSpring,
  withTiming,
  Easing as ReanimatedEasing,
} from 'react-native-reanimated';
import { useAppStore } from '../../store/useAppStore';
import { useQuestStore } from '../../store/useQuestStore';
import { OrbState, OrbThemeId } from '../../types';

interface HavenlyOrbProps {
  size?: number;
  state?: OrbState;
  themeId?: OrbThemeId;
  level?: number;
  onPress?: () => void;
}

interface ThemeConfig {
  breathDuration: number;
  bodyGrad: {
    stop0: string;
    stop30: string;
    stop70: string;
    stop100: string;
  };
  edgeGlow: string;
  plasma: {
    start: string;
    mid: string;
    end: string;
  };
  ring: {
    start: string;
    mid: string;
    end: string;
  };
  shadow: string;
}

const THEME_CONFIGS: Record<OrbThemeId, ThemeConfig> = {
  default: {
    breathDuration: 2500,
    bodyGrad: {
      stop0: '#9AD8D0',
      stop30: '#4E9E97',
      stop70: '#2F6F6A',
      stop100: '#1B4542',
    },
    edgeGlow: '#56A39C',
    plasma: { start: '#BEEAE4', mid: '#56A39C', end: '#2F6F6A' },
    ring: { start: '#A5DCD5', mid: '#56A39C', end: '#2F6F6A' },
    shadow: '#1F4F4B',
  },
  aurora: {
    breathDuration: 2600,
    bodyGrad: {
      stop0: '#A6DFD5',
      stop30: '#53A89E',
      stop70: '#2D726B',
      stop100: '#17443F',
    },
    edgeGlow: '#53A89E',
    plasma: { start: '#C6EDE6', mid: '#53A89E', end: '#2E7D62' },
    ring: { start: '#A6DFD5', mid: '#53A89E', end: '#2E7D62' },
    shadow: '#1D4F49',
  },
  deep_ocean: {
    breathDuration: 2800,
    bodyGrad: {
      stop0: '#94CFD9',
      stop30: '#4A93A1',
      stop70: '#2A626E',
      stop100: '#163A42',
    },
    edgeGlow: '#4A93A1',
    plasma: { start: '#BDE4EB', mid: '#4A93A1', end: '#2A626E' },
    ring: { start: '#94CFD9', mid: '#4A93A1', end: '#2A626E' },
    shadow: '#1B434C',
  },
  ember: {
    breathDuration: 2500,
    bodyGrad: {
      stop0: '#ECC5AD',
      stop30: '#D49572',
      stop70: '#B56F4B',
      stop100: '#5C3320',
    },
    edgeGlow: '#C9825B',
    plasma: { start: '#F5DDD0', mid: '#C9825B', end: '#9C5838' },
    ring: { start: '#ECC5AD', mid: '#C9825B', end: '#9C5838' },
    shadow: '#6E3C24',
  },
};

// All available orbital bubbles across level tiers
const ALL_BUBBLES = [
  { dx: -70, dy: -60, r: 8, delay: 0 },
  { dx: 72, dy: -50, r: 7, delay: 400 },
  { dx: -80, dy: 20, r: 6, delay: 800 },
  { dx: 75, dy: 30, r: 9, delay: 200 },
  { dx: -50, dy: -80, r: 5, delay: 600 },
  { dx: 55, dy: -80, r: 6, delay: 1000 },
  // Level 3+ extra particles
  { dx: -35, dy: 65, r: 5, delay: 350 },
  { dx: 40, dy: 65, r: 6, delay: 750 },
  // Level 5+ extra particles
  { dx: -85, dy: -25, r: 4, delay: 150 },
  { dx: 85, dy: -15, r: 5, delay: 500 },
  // Level 8+ celestial particles
  { dx: 0, dy: -95, r: 4, delay: 900 },
  { dx: 0, dy: 85, r: 5, delay: 250 },
];

// Ring color configurations evolved by level milestones
function getLevelRingColors(level: number, defaultColors: { start: string; mid: string; end: string }) {
  if (level >= 8) {
    // Level 8+: Sage Teal -> Warm Clay
    return { start: '#A5DCD5', mid: '#56A39C', end: '#C9825B' };
  }
  if (level >= 5) {
    // Level 5+: Deep Teal -> Soft Sage
    return { start: '#9AD8D0', mid: '#2F6F6A', end: '#56A39C' };
  }
  if (level >= 3) {
    // Level 3+: Luminous Sage Teal
    return { start: '#A6DFD5', mid: '#53A89E', end: '#2E7D62' };
  }
  return defaultColors;
}

export const HavenlyOrb: React.FC<HavenlyOrbProps> = ({
  size = 140,
  state: propState,
  themeId: propThemeId,
  level: propLevel,
  onPress,
}) => {
  const storeOrbState = useAppStore((s) => s.orbState);
  const behavioralTasksCompleted = useAppStore((s) => s.behavioralTasksCompleted || 0);
  const questStoreLevel = useQuestStore((s) => s.level);

  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const bodyGradId = `bodyGrad_${uid}`;
  const bellyGradId = `bellyGrad_${uid}`;
  const blushGradId = `blushGrad_${uid}`;
  const ringGradId = `ringGrad_${uid}`;

  const effectiveLevel = propLevel ?? questStoreLevel ?? 1;
  const orbState = propState || storeOrbState;

  // Somatic theme unlock
  const activeThemeId: OrbThemeId =
    propThemeId ||
    (behavioralTasksCompleted >= 6
      ? 'deep_ocean'
      : behavioralTasksCompleted >= 3
        ? 'aurora'
        : 'default');

  const themeConfig = THEME_CONFIGS[activeThemeId] || THEME_CONFIGS.default;
  const ringColors = getLevelRingColors(effectiveLevel, themeConfig.ring);

  // Determine active particle count based on level
  const particleCount = effectiveLevel >= 8 ? 12 : effectiveLevel >= 5 ? 10 : effectiveLevel >= 3 ? 8 : 6;
  const activeBubbles = ALL_BUBBLES.slice(0, particleCount);

  // ── Animated Values ──────────────────────────────────────────────────────
  const floatAnim = useRef(new Animated.Value(0)).current;
  const breathAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringRotate = useRef(new Animated.Value(0)).current;
  const blinkAnim = useRef(new Animated.Value(1)).current;
  const squishAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.5)).current;
  const bubbleAnims = useRef(ALL_BUBBLES.map(() => new Animated.Value(0))).current;

  // ── Reanimated values for Celebration Burst ───────────────────────────────
  const celebrateScale = useSharedValue(1);
  const celebrateBurst = useSharedValue(0);
  const celebrateOpacity = useSharedValue(0);

  // Trigger celebration on state === 'celebrate'
  useEffect(() => {
    if (orbState === 'celebrate') {
      celebrateScale.value = withSequence(
        withSpring(1.24, { damping: 5, stiffness: 200 }),
        withSpring(1.0, { damping: 8, stiffness: 120 })
      );
      celebrateOpacity.value = withSequence(
        withTiming(1, { duration: 150 }),
        withTiming(0, { duration: 900, easing: ReanimatedEasing.out(ReanimatedEasing.ease) })
      );
      celebrateBurst.value = 0;
      celebrateBurst.value = withTiming(1, {
        duration: 900,
        easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
      });
    }
  }, [orbState, celebrateScale, celebrateBurst, celebrateOpacity]);

  const celebrateBurstStyle = useAnimatedStyle(() => {
    return {
      opacity: celebrateOpacity.value,
      transform: [{ scale: 0.8 + celebrateBurst.value * 0.7 }],
    };
  });

  const celebrateRootStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: celebrateScale.value }],
    };
  });

  // ── Core Animation Loop ──────────────────────────────────────────────────
  useEffect(() => {
    const anims: Animated.CompositeAnimation[] = [];

    // Float loop
    anims.push(
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, {
            toValue: -10,
            duration: 2200,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.sin),
          }),
          Animated.timing(floatAnim, {
            toValue: 10,
            duration: 2200,
            useNativeDriver: true,
            easing: Easing.inOut(Easing.sin),
          }),
        ])
      )
    );

    // Ring spin (slightly faster at higher levels)
    const ringSpeed = Math.max(3800, 6000 - (effectiveLevel - 1) * 200);
    anims.push(
      Animated.loop(
        Animated.timing(ringRotate, {
          toValue: 1,
          duration: ringSpeed,
          useNativeDriver: true,
          easing: Easing.linear,
        })
      )
    );

    // Aura pulse
    anims.push(
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
          Animated.timing(glowAnim, { toValue: 0.35, duration: 1800, useNativeDriver: true }),
        ])
      )
    );

    // Blink loop
    const blinkLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(3500),
        Animated.timing(blinkAnim, { toValue: 0.05, duration: 80, useNativeDriver: true }),
        Animated.timing(blinkAnim, { toValue: 1, duration: 80, useNativeDriver: true }),
        Animated.timing(blinkAnim, { toValue: 0.05, duration: 80, useNativeDriver: true }),
        Animated.timing(blinkAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
      ])
    );
    anims.push(blinkLoop);

    // Breathing rhythm
    if (orbState === 'idle' || orbState === 'listening' || orbState === 'celebrate') {
      anims.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(breathAnim, {
              toValue: 1.06,
              duration: themeConfig.breathDuration,
              useNativeDriver: true,
            }),
            Animated.timing(breathAnim, {
              toValue: 0.96,
              duration: themeConfig.breathDuration,
              useNativeDriver: true,
            }),
          ])
        )
      );
    }

    // Speaking rhythm
    if (orbState === 'speaking') {
      anims.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.14, duration: 160, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 0.92, duration: 200, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1.08, duration: 180, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1.0, duration: 180, useNativeDriver: true }),
          ])
        )
      );
    }

    // Thinking rhythm (gentle wobble)
    if (orbState === 'thinking') {
      anims.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 0.94, duration: 600, useNativeDriver: true }),
          ])
        )
      );
    }

    // Floating bubbles
    activeBubbles.forEach((b, i) => {
      bubbleAnims[i].setValue(0);
      anims.push(
        Animated.loop(
          Animated.sequence([
            Animated.delay(b.delay),
            Animated.timing(bubbleAnims[i], {
              toValue: 1,
              duration: 3000 + i * 180,
              useNativeDriver: true,
              easing: Easing.inOut(Easing.sin),
            }),
            Animated.timing(bubbleAnims[i], {
              toValue: 0,
              duration: 3000 + i * 180,
              useNativeDriver: true,
              easing: Easing.inOut(Easing.sin),
            }),
          ])
        )
      );
    });

    anims.forEach((a) => a.start());
    return () => {
      anims.forEach((a) => a.stop());
    };
  }, [orbState, themeConfig.breathDuration, effectiveLevel]);

  // Tap squish
  const handlePress = useCallback(() => {
    squishAnim.setValue(1);
    Animated.sequence([
      Animated.timing(squishAnim, { toValue: 0.85, duration: 100, useNativeDriver: true }),
      Animated.spring(squishAnim, { toValue: 1.12, useNativeDriver: true, friction: 3 }),
      Animated.spring(squishAnim, { toValue: 1.0, useNativeDriver: true, friction: 5 }),
    ]).start();
    onPress?.();
  }, [onPress, squishAnim]);

  const spin = ringRotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const s = size;

  const combinedScale = Animated.multiply(
    orbState === 'speaking' || orbState === 'thinking' ? pulseAnim : breathAnim,
    squishAnim
  );

  return (
    <TouchableWithoutFeedback
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`Havenly mascot, level ${effectiveLevel}`}
    >
      <Reanimated.View style={[styles.wrapper, { width: s * 2, height: s * 2 }, celebrateRootStyle]}>
        {/* Celebration Particle Burst Overlay */}
        <Reanimated.View
          style={[
            styles.celebrationOverlay,
            { width: s * 1.8, height: s * 1.8, left: s * 0.1, top: s * 0.1 },
            celebrateBurstStyle,
          ]}
          pointerEvents="none"
        >
          <Svg width={s * 1.8} height={s * 1.8} viewBox="0 0 200 200">
            {/* Radiant Sparkle Burst rays */}
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const x1 = 100 + Math.cos(rad) * 65;
              const y1 = 100 + Math.sin(rad) * 65;
              const x2 = 100 + Math.cos(rad) * 92;
              const y2 = 100 + Math.sin(rad) * 92;
              const starX = 100 + Math.cos(rad) * 96;
              const starY = 100 + Math.sin(rad) * 96;
              const starColor = idx % 2 === 0 ? '#FACC15' : '#C084FC';
              return (
                <React.Fragment key={deg}>
                  <Path
                    d={`M ${x1} ${y1} L ${x2} ${y2}`}
                    stroke={starColor}
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  <Circle cx={starX} cy={starY} r="3" fill={starColor} />
                </React.Fragment>
              );
            })}
          </Svg>
        </Reanimated.View>

        {/* Orbiting particles (bubbles) */}
        {activeBubbles.map((b, i) => {
          const floatY = bubbleAnims[i].interpolate({
            inputRange: [0, 1],
            outputRange: [0, -10],
          });
          const bubbleColor =
            effectiveLevel >= 5 && i % 2 === 1
              ? 'rgba(201, 130, 91, 0.32)'
              : 'rgba(47, 111, 106, 0.22)';

          return (
            <Animated.View
              key={i}
              style={[
                styles.bubble,
                {
                  width: b.r * 1.6,
                  height: b.r * 1.6,
                  borderRadius: b.r,
                  left: s + b.dx - b.r * 0.8,
                  top: s + b.dy - b.r * 0.8,
                  backgroundColor: bubbleColor,
                  borderColor: 'rgba(86, 163, 156, 0.25)',
                  transform: [{ translateY: floatY }],
                },
              ]}
            />
          );
        })}

        {/* Soft grounded shadow */}
        <Animated.View
          style={[
            styles.shadow,
            {
              width: s * 0.56,
              bottom: s * 0.12,
              left: s - (s * 0.56) / 2,
              opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.14] }),
            },
          ]}
        />

        {/* Main mascot body */}
        <Animated.View
          style={[
            styles.mascotRoot,
            {
              width: s,
              height: s,
              left: s / 2,
              top: s / 2,
              transform: [{ translateY: floatAnim }, { scale: combinedScale }],
            },
          ]}
        >
          <Svg width={s} height={s} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id={bodyGradId} cx="38%" cy="32%" r="72%">
                <Stop offset="0%" stopColor={themeConfig.bodyGrad.stop0} stopOpacity="1" />
                <Stop offset="40%" stopColor={themeConfig.bodyGrad.stop30} stopOpacity="1" />
                <Stop offset="82%" stopColor={themeConfig.bodyGrad.stop70} stopOpacity="1" />
                <Stop offset="100%" stopColor={themeConfig.bodyGrad.stop100} stopOpacity="1" />
              </RadialGradient>

              <RadialGradient id={bellyGradId} cx="50%" cy="55%" r="55%">
                <Stop offset="0%" stopColor="#E6F4F1" stopOpacity="0.42" />
                <Stop offset="100%" stopColor="#E6F4F1" stopOpacity="0" />
              </RadialGradient>

              <RadialGradient id={blushGradId} cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#E89D86" stopOpacity="0.6" />
                <Stop offset="100%" stopColor="#E89D86" stopOpacity="0" />
              </RadialGradient>
            </Defs>

            {/* Sprout / leaf crest for real mascot silhouette */}
            <Path
              d="M 100 32 Q 98 16, 86 12 Q 96 8, 102 22 Q 108 10, 118 14 Q 106 20, 102 32 Z"
              fill={themeConfig.bodyGrad.stop0}
            />
            <Path
              d="M 100 34 Q 100 22, 100 18"
              stroke={themeConfig.bodyGrad.stop70}
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Solid fallback fill + shaded mascot body */}
            <Circle cx="100" cy="108" r="80" fill={themeConfig.bodyGrad.stop30} />
            <Circle cx="100" cy="108" r="80" fill={`url(#${bodyGradId})`} />

            {/* Soft inner face/belly glow */}
            <Ellipse cx="100" cy="122" rx="58" ry="48" fill={`url(#${bellyGradId})`} />

            {/* Gentle top highlight */}
            <Ellipse cx="82" cy="60" rx="28" ry="12" fill="#FFFFFF" opacity="0.28" transform="rotate(-18 82 60)" />

            {/* Warm clay-rose cheeks */}
            <Ellipse cx="62" cy="120" rx="15" ry="9" fill="#E89D86" opacity="0.35" />
            <Ellipse cx="138" cy="120" rx="15" ry="9" fill="#E89D86" opacity="0.35" />
            <Ellipse cx="62" cy="120" rx="16" ry="10" fill={`url(#${blushGradId})`} />
            <Ellipse cx="138" cy="120" rx="16" ry="10" fill={`url(#${blushGradId})`} />

            {/* State-aware expressive eyes */}
            {orbState === 'speaking' || orbState === 'celebrate' ? (
              <>
                <Path
                  d="M 67 104 Q 75 93, 83 104"
                  stroke="#153532"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
                <Path
                  d="M 117 104 Q 125 93, 133 104"
                  stroke="#153532"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            ) : orbState === 'thinking' ? (
              <>
                <Circle cx="75" cy="98" r="7.5" fill="#153532" />
                <Circle cx="77" cy="95" r="2.6" fill="#FFFFFF" />
                <Circle cx="125" cy="98" r="7.5" fill="#153532" />
                <Circle cx="127" cy="95" r="2.6" fill="#FFFFFF" />
              </>
            ) : (
              <>
                <Circle cx="75" cy="103" r={orbState === 'listening' ? 8.5 : 7.5} fill="#153532" />
                <Circle cx="72.5" cy="100" r="2.8" fill="#FFFFFF" />
                <Circle cx="77.5" cy="105.5" r="1.3" fill="#FFFFFF" opacity="0.7" />
                <Circle cx="125" cy="103" r={orbState === 'listening' ? 8.5 : 7.5} fill="#153532" />
                <Circle cx="122.5" cy="100" r="2.8" fill="#FFFFFF" />
                <Circle cx="127.5" cy="105.5" r="1.3" fill="#FFFFFF" opacity="0.7" />
              </>
            )}

            {/* State-aware mouth */}
            {orbState === 'celebrate' || orbState === 'speaking' ? (
              <Path
                d="M 85 119 Q 100 137, 115 119 Z"
                fill="#153532"
                stroke="#153532"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            ) : orbState === 'listening' ? (
              <Ellipse cx="100" cy="123" rx="6" ry="7" fill="#153532" />
            ) : orbState === 'thinking' ? (
              <Path
                d="M 92 122 Q 100 119, 108 122"
                stroke="#153532"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              <Path
                d="M 86 120 Q 100 133, 114 120"
                stroke="#153532"
                strokeWidth="4.5"
                strokeLinecap="round"
                fill="none"
              />
            )}

            {/* Level 5+ subtle milestone star */}
            {effectiveLevel >= 5 ? (
              <Path
                d="M 142 56 L 144 50 L 146 56 L 152 58 L 146 60 L 144 66 L 142 60 L 136 58 Z"
                fill="#FBF9F5"
                opacity="0.85"
              />
            ) : null}
          </Svg>
        </Animated.View>

        {/* Orbital ring (Dynamic Level Colors) */}
        <Animated.View
          style={[
            styles.ring,
            {
              width: s * 1.4,
              height: s * 0.42,
              left: s - (s * 1.4) / 2,
              top: s - (s * 0.42) / 2 + s * 0.04,
              transform: [{ translateY: floatAnim }, { rotateX: '68deg' }, { rotate: spin }],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox="0 0 290 90">
            <Defs>
              <LinearGradient id={ringGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={ringColors.start} stopOpacity="0.65" />
                <Stop offset="50%" stopColor={ringColors.mid} stopOpacity="0.3" />
                <Stop offset="100%" stopColor={ringColors.end} stopOpacity="0.65" />
              </LinearGradient>
            </Defs>
            <Ellipse
              cx="145"
              cy="45"
              rx="140"
              ry="38"
              fill="none"
              stroke={ringColors.mid}
              strokeOpacity="0.28"
              strokeWidth="4"
            />
            <Ellipse
              cx="145"
              cy="45"
              rx="140"
              ry="38"
              fill="none"
              stroke={`url(#${ringGradId})`}
              strokeWidth="4"
            />
          </Svg>
        </Animated.View>

        {/* Listening ripple rings */}
        {orbState === 'listening' && (
          <>
            <Animated.View
              style={[
                styles.ripple,
                { width: s * 0.9, height: s * 0.9, borderRadius: s * 0.45, left: s * 0.55, top: s * 0.55 },
              ]}
            />
            <Animated.View
              style={[
                styles.ripple,
                styles.ripple2,
                { width: s * 0.9, height: s * 0.9, borderRadius: s * 0.45, left: s * 0.55, top: s * 0.55 },
              ]}
            />
          </>
        )}
      </Reanimated.View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignSelf: 'center',
  },
  celebrationOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  mascotRoot: {
    position: 'absolute',
  },
  ring: {
    position: 'absolute',
  },
  bubble: {
    position: 'absolute',
    borderWidth: 1,
  },
  shadow: {
    position: 'absolute',
    height: 10,
    borderRadius: 999,
    backgroundColor: '#1F2A2B',
  },
  ripple: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(47, 111, 106, 0.3)',
    backgroundColor: 'transparent',
  },
  ripple2: {
    borderColor: 'rgba(86, 163, 156, 0.22)',
  },
});

export default HavenlyOrb;
