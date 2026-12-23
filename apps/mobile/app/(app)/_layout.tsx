import { Tabs } from 'expo-router';
import { RewardHost } from '../../components/reward-host';
import { SidqTabBar, type TabItem } from '../../components/tab-bar';
import { withBackHistory } from '../../lib/back-history';
import { useCopy } from '../../lib/i18n/locale-context';
import { DayProvider, useDay } from '../../lib/day-store';
import { missedPrayers } from '../../lib/day-model';

/**
 * Four labelled tabs: اليوم · المراجعة · التسجيل · السجل.
 * Review and record are focused flows (no menu). Profile opens from the
 * header avatar and keeps the menu with no tab selected. Everything else is
 * a pushed screen without the menu.
 */
function tabItems(
  copy: ReturnType<typeof useCopy>,
  voiceOn: boolean,
): readonly TabItem[] {
  const all: TabItem[] = [
    { name: 'today', label: copy.today, icon: 'home' },
    { name: 'tally', label: copy.review, icon: 'review', focusedFlow: true },
    { name: 'record', label: copy.record, icon: 'mic', focusedFlow: true },
    { name: 'history', label: copy.history, icon: 'bars' },
  ];
  // No on-device recognition on this phone: no record tab, manual stays.
  return voiceOn ? all : all.filter((item) => item.name !== 'record');
}

const HIDDEN = [
  'manual-check',
  'scorecard',
  'journey',
  'badges',
  'credits',
  'about',
  'quests',
  'garden',
  'profile',
] as const;

export default function AppLayout() {
  return (
    <DayProvider>
      <AppTabs />
    </DayProvider>
  );
}

function AppTabs() {
  const copy = useCopy();
  const { day, me } = useDay();
  const missed = day ? missedPrayers(day.items).length : 0;
  const voiceOn = me?.features?.voice === true;
  const items = tabItems(copy, voiceOn);
  const hidden = voiceOn ? HIDDEN : [...HIDDEN, 'record'];

  return (
    <>
      <Tabs
        initialRouteName="today"
        backBehavior="history"
        UNSTABLE_router={withBackHistory}
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (
          <SidqTabBar
            {...props}
            items={items}
            menuRoutes={['profile']}
            badges={{
              today: {
                count: missed,
                label: copy.missedBadge(missed),
              },
            }}
          />
        )}
      >
        {items.map((item) => (
          <Tabs.Screen key={item.name} name={item.name} />
        ))}
        {hidden.map((name) => (
          <Tabs.Screen key={name} name={name} options={{ href: null }} />
        ))}
      </Tabs>
      <RewardHost />
    </>
  );
}
