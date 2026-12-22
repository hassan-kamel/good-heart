import { colors, elevation, radius, space } from '@good-heart/design-system';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '../lib/copy';
import { appFonts } from '../lib/fonts';
import { haptic } from '../lib/haptics';
import { Icon, type IconName } from './icons';
import { PressableScale } from './motion';

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

export type TabItem = {
  name: string;
  label: string;
  icon: IconName;
  /** Focused flows (recording and review) hide the menu. */
  focusedFlow?: boolean;
  /** Other routes that show this tab as current (Leaderboard lights Groups). */
  aliases?: readonly string[];
};

/**
 * Floating menu: icon plus a short visible label, a soft green indicator
 * behind the active tab, and a red count badge on Today. Routes in
 * `menuRoutes` (Profile) show the bar with no tab selected; other unlisted
 * routes and focused flows render without it.
 */
export function SidqTabBar({
  state,
  navigation,
  items,
  badges,
  menuRoutes = [],
}: TabBarProps & {
  items: readonly TabItem[];
  badges?: Partial<Record<string, { count: number; label: string }>>;
  menuRoutes?: readonly string[];
}) {
  const insets = useSafeAreaInsets();
  const routeName = state.routes[state.index]?.name ?? '';
  const active = items.find(
    (item) => item.name === routeName || item.aliases?.includes(routeName),
  );
  const plainMenu = !active && menuRoutes.includes(routeName);
  if ((!active && !plainMenu) || active?.focusedFlow) return null;
  const activeName = active?.name ?? '';

  return (
    <View
      style={[
        styles.wrap,
        { paddingBottom: Math.max(insets.bottom, space.sm) },
      ]}
    >
      <View
        role="tablist"
        aria-label={copy.mainNav}
        style={[styles.bar, { maxWidth: items.length * 96 + 16 }]}
      >
        {items.map((item) => {
          const route = state.routes.find((r) => r.name === item.name);
          if (!route) return null;
          const focused = activeName === item.name;
          const current = focused && routeName === item.name;
          const badge = badges?.[item.name];
          const showBadge = badge !== undefined && badge.count > 0;
          const a11yLabel = showBadge
            ? `${item.label}${copy.comma}${badge.label}`
            : item.label;
          return (
            <PressableScale
              key={item.name}
              to={0.92}
              role="tab"
              aria-selected={focused}
              accessibilityLabel={a11yLabel}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!current && !event.defaultPrevented) {
                  haptic.select();
                  navigation.navigate(route.name, route.params);
                }
              }}
              style={styles.tab}
            >
              <View style={[styles.indicator, focused && styles.indicatorOn]} />
              <Icon
                name={item.icon}
                size={22}
                color={focused ? colors.accentHover : colors.muted}
                strokeWidth={focused ? 2.15 : 1.8}
              />
              <Text
                numberOfLines={1}
                style={[styles.label, focused && styles.labelOn]}
                aria-hidden
              >
                {item.label}
              </Text>
              {showBadge ? (
                <View style={styles.badge} aria-hidden>
                  <Text style={styles.badgeText}>{badge.count}</Text>
                </View>
              ) : null}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

/** Scroll padding that keeps the last card clear of the floating menu. */
export const TAB_BAR_CLEARANCE = 104;

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    bottom: 0,
    left: 0,
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    position: 'absolute',
    right: 0,
  },
  bar: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.navigation,
    borderWidth: 1,
    boxShadow: elevation.navigation,
    flexDirection: 'row',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: 7,
    width: '100%',
  },
  tab: {
    alignItems: 'center',
    borderRadius: 16,
    flex: 1,
    justifyContent: 'center',
    gap: 2,
    minHeight: 56,
    minWidth: 44,
  },
  label: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: 12,
    lineHeight: 16,
  },
  labelOn: { color: colors.accentHover, fontFamily: appFonts.uiBold },
  indicator: {
    backgroundColor: 'transparent',
    borderRadius: 14,
    bottom: 5,
    left: 4,
    position: 'absolute',
    right: 4,
    top: 5,
  },
  indicatorOn: { backgroundColor: colors.accentSoft },
  badge: {
    alignItems: 'center',
    backgroundColor: colors.negative,
    borderColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 2,
    height: 20,
    justifyContent: 'center',
    minWidth: 20,
    paddingHorizontal: space.xs,
    position: 'absolute',
    start: '50%',
    marginStart: 6,
    top: 2,
  },
  badgeText: {
    color: colors.onAccent,
    fontFamily: appFonts.uiBold,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    lineHeight: 13,
  },
});
