import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import type { TabKey } from '../types';
import { colors } from '../theme';

type Props = {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  children: React.ReactNode;
};

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

// The shop still uses placeholder products and a simulated checkout. App Store (2.1/2.3)
// and Google Play (deceptive behavior) reject non-functional purchase flows, so the tab
// stays hidden until real inventory and QPay payments are connected.
export const SHOP_ENABLED = false;

const tabs: { key: TabKey; label: string; icon: IoniconName; activeIcon: IoniconName }[] = [
  { key: 'home', label: 'Нүүр', icon: 'home-outline', activeIcon: 'home' },
  { key: 'run', label: 'Гүйлт', icon: 'footsteps-outline', activeIcon: 'footsteps' },
  ...(SHOP_ENABLED ? [{ key: 'explore' as const, label: 'Shop', icon: 'bag-handle-outline' as const, activeIcon: 'bag-handle' as const }] : []),
  { key: 'profile', label: 'Профайл', icon: 'person-outline', activeIcon: 'person' }
];

export function Shell({ activeTab, onTabChange, children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={styles.content}>{children}</View>
      <View style={[styles.tabs, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <BlurView intensity={72} tint="dark" style={styles.tabGlass}>
          {tabs.map(tab => {
            const active = tab.key === activeTab;
            return (
              <Pressable
                key={tab.key}
                style={[styles.tab, active && styles.activeTab]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={tab.label}
                onPress={() => {
                  if (!active) onTabChange(tab.key);
                }}
              >
                <Ionicons
                  name={active ? tab.activeIcon : tab.icon}
                  size={active ? 19 : 21}
                  color={active ? ACTIVE_CONTENT_COLOR : INACTIVE_COLOR}
                />
                <Text style={[styles.label, active && styles.activeLabel]} numberOfLines={1}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </BlurView>
      </View>
    </View>
  );
}

const INACTIVE_COLOR = 'rgba(219,232,237,0.62)';
const ACTIVE_CONTENT_COLOR = colors.bg;

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, backgroundColor: colors.bg, overflow: 'hidden' },
  content: { flex: 1, minHeight: 0, overflow: 'hidden' },
  tabs: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 0,
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOpacity: 0.38,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 }
  },
  tabGlass: {
    flexDirection: 'row',
    minHeight: 64,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(8,18,24,0.82)',
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 8
  },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 18 },
  activeTab: {
    flex: 1.7,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 }
  },
  label: { color: INACTIVE_COLOR, fontSize: 9, fontWeight: '900' },
  activeLabel: { color: ACTIVE_CONTENT_COLOR, fontSize: 12 }
});
