import { Redirect, Tabs } from 'expo-router';
import { RewardHost } from '../../components/reward-host';
import { SidqTabBar, type TabItem } from '../../components/tab-bar';
import { LoadingBlock } from '../../components/ui';
import { authClient } from '../../lib/auth-client';
import { useCopy } from '../../lib/i18n/locale-context';
import { DayProvider, useDay } from '../../lib/day-store';
import { missedPrayers } from '../../lib/day-model';

/**
 * Five labelled tabs: اليوم · المراجعة · التسجيل · السجل · المجموعات.
 * Review and record are focused flows (no menu). Profile opens from the
 * header avatar and keeps the menu with no tab selected. Everything else is
 * a pushed screen without the menu.
 */
function tabItems(copy: ReturnType<typeof useCopy>): readonly TabItem[] {
  return [
    { name: 'today', label: copy.today, icon: 'home' },
    { name: 'tally', label: copy.review, icon: 'review', focusedFlow: true },
    { name: 'record', label: copy.record, icon: 'mic', focusedFlow: true },
    { name: 'history', label: copy.history, icon: 'bars' },
    {
      name: 'groups',
      label: copy.groups,
      icon: 'users',
      aliases: ['leaderboard', 'circle/[id]'],
    },
  ];
}

const HIDDEN = [
  'manual-check',
  'scorecard',
  'journey',
  'badges',
  'credits',
  'quests',
  'garden',
  'onboarding',
  'leaderboard',
  'profile',
  'circle/[id]',
] as const;

export default function AppLayout() {
  const copy = useCopy();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return <LoadingBlock label={copy.loading} />;
  }

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return (
    <DayProvider>
      <AppTabs />
    </DayProvider>
  );
}

function AppTabs() {
  const copy = useCopy();
  const { day } = useDay();
  const missed = day ? missedPrayers(day.items).length : 0;
  const items = tabItems(copy);

  return (
    <>
      <Tabs
        initialRouteName="today"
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
        {HIDDEN.map((name) => (
          <Tabs.Screen key={name} name={name} options={{ href: null }} />
        ))}
      </Tabs>
      <RewardHost />
    </>
  );
}
