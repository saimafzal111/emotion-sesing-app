import { useThemeContext } from '@/components/ThemeContext';
import { FileText, History, Mic } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';

const { width } = Dimensions.get('window');

interface AnimatedSplashProps {
  onFinish: () => void;
}

export default function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const { theme } = useThemeContext();
  const isDark = theme === 'dark';

  // Branding Animations
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const logoPulseScale = useRef(new Animated.Value(1)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const brandingOpacity = useRef(new Animated.Value(0)).current;
  const brandingTranslateY = useRef(new Animated.Value(30)).current;

  // Layered Rings Animations
  const ring1Scale = useRef(new Animated.Value(1)).current;
  const ring1Opacity = useRef(new Animated.Value(0.4)).current;
  const ring2Scale = useRef(new Animated.Value(1)).current;
  const ring2Opacity = useRef(new Animated.Value(0.2)).current;

  // History Section Animations
  const historyOpacity = useRef(new Animated.Value(0)).current;
  const historyTranslateY = useRef(new Animated.Value(60)).current;

  // Global Fade Out
  const screenFadeOut = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Start Continuous Pulse Immediately
    const pulsingAnimation = Animated.loop(
      Animated.parallel([
        // Main Circle Breathing
        Animated.sequence([
          Animated.timing(logoPulseScale, { toValue: 1.05, duration: 2000, useNativeDriver: true }),
          Animated.timing(logoPulseScale, { toValue: 1, duration: 2000, useNativeDriver: true }),
        ]),
        // Ring 1 Continuous Ripple
        Animated.sequence([
          Animated.timing(ring1Scale, { toValue: 1.6, duration: 3000, useNativeDriver: true }),
          Animated.timing(ring1Scale, { toValue: 1, duration: 0, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(ring1Opacity, { toValue: isDark ? 0.8 : 0.5, duration: 500, useNativeDriver: true }),
          Animated.timing(ring1Opacity, { toValue: 0, duration: 2500, useNativeDriver: true }),
        ]),
        // Ring 2 Continuous Ripple (Staggered)
        Animated.sequence([
          Animated.delay(1500),
          Animated.timing(ring2Scale, { toValue: 2.2, duration: 3000, useNativeDriver: true }),
          Animated.timing(ring2Scale, { toValue: 1, duration: 0, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.delay(1500),
          Animated.timing(ring2Opacity, { toValue: isDark ? 0.6 : 0.3, duration: 500, useNativeDriver: true }),
          Animated.timing(ring2Opacity, { toValue: 0, duration: 2500, useNativeDriver: true }),
        ]),
      ])
    );

    pulsingAnimation.start();

    // 2. Branding & Content Sequence
    Animated.sequence([
      // Phase 1: Branding entrance
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, friction: 7, tension: 40, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(brandingOpacity, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(brandingTranslateY, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ]),

      // Phase 2: Show History Summary
      Animated.delay(500),
      Animated.parallel([
        Animated.timing(historyOpacity, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(historyTranslateY, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ]),

      // Phase 3: Long Hold
      Animated.delay(3000),

      // Phase 4: Final Fade (Ripples will fade with this)
      Animated.timing(screenFadeOut, { toValue: 0, duration: 1000, useNativeDriver: true }),
    ]).start(() => {
      onFinish();
    });

    return () => pulsingAnimation.stop();
  }, []);

  // Theme Colors
  const textColor = isDark ? '#FFFFFF' : '#111827';
  const subTextColor = isDark ? '#94A3B8' : '#6B7280';
  const bgColor = isDark ? '#000000' : '#FFFFFF';
  const cardBg = isDark ? '#111827' : '#F3F4F6';
  const panelBg = isDark ? '#0A0A0A' : '#FFFFFF';
  const dividerColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';
  const iconBoxBgText = isDark ? '#1E293B' : '#EEF2FF';
  const iconBoxBgVoice = isDark ? '#064E3B' : '#ECFDF5';
  const iconBoxBgHistory = isDark ? '#312E81' : '#F5F3FF';

  // Increased visibility for dark mode rings
  const ringColor = isDark ? 'rgba(129, 140, 248, 0.7)' : 'rgba(99, 102, 241, 0.2)';

  return (
    <Animated.View style={[styles.container, { opacity: screenFadeOut, backgroundColor: bgColor }]}>

      {/* Top Section: Branding (Layered Rings) */}
      <View style={styles.topSection}>
        <View style={styles.logoContainer}>
          {/* Animated Background Rings */}
          <Animated.View style={[
            styles.ring,
            {
              opacity: ring1Opacity,
              transform: [{ scale: ring1Scale }],
              borderColor: ringColor
            }
          ]} />
          <Animated.View style={[
            styles.ring,
            {
              opacity: ring2Opacity,
              transform: [{ scale: ring2Scale }],
              borderColor: ringColor,
              width: 100,
              height: 100,
              borderRadius: 50,
            }
          ]} />

          <Animated.View style={[
            { opacity: logoOpacity, transform: [{ scale: Animated.multiply(logoScale, logoPulseScale) }] }
          ]}>
            <View style={styles.logoCircle}>
              {/* Merged Visual: Text + Mic */}
              <View style={styles.mergedIconContainer}>
                <View style={[styles.iconWrapper, { top: -6, left: -6, opacity: 0.8 }]}>
                  <FileText size={24} color="#6366F1" />
                </View>
                <View style={[styles.iconWrapper, { bottom: -6, right: -6 }]}>
                  <Mic size={28} color="#10B981" />
                </View>
                {/* Subtle link or center dot to show fusion */}
                <View style={[styles.fusionDot, { backgroundColor: isDark ? '#FFFFFF' : '#6366F1' }]} />
              </View>
            </View>
          </Animated.View>
        </View>

        <Animated.View style={[
          styles.brandingText,
          { opacity: brandingOpacity, transform: [{ translateY: brandingTranslateY }] }
        ]}>
          <Text style={[styles.title, { color: textColor }]}>Emotion{"\n"}Sensing AI</Text>
          <Text style={[styles.subtitle, { color: subTextColor }]}>
            NEURAL  ·  REAL-TIME  ·  AWARE
          </Text>
        </Animated.View>
      </View>

      {/* Bottom Section: History / Summary */}
      <Animated.View style={[
        styles.historySection,
        {
          opacity: historyOpacity,
          transform: [{ translateY: historyTranslateY }],
          backgroundColor: panelBg
        }
      ]}>
        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: cardBg }]}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>80%</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#64748B' : '#94A3B8' }]}>POS</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: cardBg }]}>
            <Text style={[styles.statValue, { color: '#6366F1' }]}>0%</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#64748B' : '#94A3B8' }]}>NEU</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: cardBg }]}>
            <Text style={[styles.statValue, { color: '#F43F5E' }]}>20%</Text>
            <Text style={[styles.statLabel, { color: isDark ? '#64748B' : '#94A3B8' }]}>NEG</Text>
          </View>
        </View>

        {/* Lab List */}
        <View style={styles.listSection}>
          <View style={styles.listItem}>
            <View style={[styles.iconBox, { backgroundColor: iconBoxBgText }]}>
              <FileText size={20} color="#6366F1" />
            </View>
            <View style={styles.listText}>
              <Text style={[styles.listTitle, { color: textColor }]}>Text Lab</Text>
              <Text style={[styles.listSubtitle, { color: subTextColor }]}>Sentiment extraction from text</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: dividerColor }]} />

          <View style={styles.listItem}>
            <View style={[styles.iconBox, { backgroundColor: iconBoxBgVoice }]}>
              <Mic size={20} color="#10B981" />
            </View>
            <View style={styles.listText}>
              <Text style={[styles.listTitle, { color: textColor }]}>Voice Lab</Text>
              <Text style={[styles.listSubtitle, { color: subTextColor }]}>Vocal tone diagnostics</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: dividerColor }]} />

          <View style={styles.listItem}>
            <View style={[styles.iconBox, { backgroundColor: iconBoxBgHistory }]}>
              <History size={20} color="#818CF8" />
            </View>
            <View style={styles.listText}>
              <Text style={[styles.listTitle, { color: textColor }]}>History</Text>
              <Text style={[styles.listSubtitle, { color: subTextColor }]}>Past sentiment logs</Text>
            </View>
          </View>
        </View>
      </Animated.View>

    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
  topSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },
  logoContainer: {
    marginBottom: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  mergedIconContainer: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrapper: {
    position: 'absolute',
  },
  fusionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    position: 'absolute',
    opacity: 0.5,
  },
  brandingText: {
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    opacity: 0.8,
  },
  historySection: {
    width: '100%',
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    padding: 30,
    paddingBottom: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -15 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 35,
  },
  statCard: {
    width: (width - 90) / 3,
    paddingVertical: 18,
    paddingHorizontal: 10,
    borderRadius: 22,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  listSection: {
    marginBottom: 10,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 18,
  },
  listText: {
    flex: 1,
  },
  listTitle: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 3,
  },
  listSubtitle: {
    fontSize: 13,
    opacity: 0.7,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
});
