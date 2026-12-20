import { colors, space, typeScale } from '@good-heart/design-system';
import { FARD_KEYS, type PrayerTimesResponse } from '@good-heart/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fardLabels } from '../lib/copy';
import { useCopy } from '../lib/i18n/locale-context';
import { appFonts } from '../lib/fonts';
import { loadPrayerTimes, localPrayerTimes } from '../lib/prayer-times/load';
import {
  DEFAULT_LOCATION,
  locationPermission,
  readLastLocation,
  resolveDeviceLocation,
  type ResolvedLocation,
} from '../lib/prayer-times/location';
import { PressableScale } from './motion';
import { Card, Meta } from './ui';

function sameSpot(a: ResolvedLocation, b: ResolvedLocation): boolean {
  return a.lat === b.lat && a.lng === b.lng;
}

export function PrayerTimesCard({ date }: { date: string }) {
  const copy = useCopy();
  // Open on the last known city (or Cairo) with times computed on the device,
  // so the card never waits on GPS or the network to show something right.
  const [location, setLocation] = useState<ResolvedLocation>(
    () => readLastLocation() ?? DEFAULT_LOCATION,
  );
  const [data, setData] = useState<PrayerTimesResponse>(() =>
    localPrayerTimes(date, location),
  );
  const [denied, setDenied] = useState(false);
  const locationRef = useRef(location);
  locationRef.current = location;

  // Times for the current place: local first, then the API's live answer.
  useEffect(() => {
    let cancelled = false;
    setData(localPrayerTimes(date, location));
    void loadPrayerTimes(date, location).then((next) => {
      if (!cancelled) setData(next);
    });
    return () => {
      cancelled = true;
    };
  }, [date, location]);

  const locate = useCallback(async (ask: boolean) => {
    const fix = await resolveDeviceLocation({ ask });
    if (fix) {
      setDenied(false);
      const current = locationRef.current;
      if (
        !sameSpot(fix, current) ||
        fix.label !== current.label ||
        current.locationSource !== 'device'
      ) {
        setLocation(fix);
      }
      return;
    }
    setDenied((await locationPermission()) === 'denied');
  }, []);

  // Follow the device once on open (asks the first time).
  useEffect(() => {
    void locate(true);
  }, [locate]);

  const place =
    location.label ??
    (location.locationSource === 'default'
      ? copy.prayerTimesDefaultLoc
      : copy.prayerTimesDeviceLoc);
  const freshness =
    data.source === 'fallback'
      ? copy.prayerTimesFallback
      : data.source === 'cache'
        ? copy.prayerTimesCached
        : null;
  const sourceLine = freshness ? `${place} · ${freshness}` : place;

  const rows: { key: string; label: string; time: string }[] = [
    ...FARD_KEYS.map((key) => ({
      key,
      label: fardLabels[key],
      time: data.timings[key],
    })),
  ];
  // Sunrise sits between Fajr and Dhuhr as informational context.
  rows.splice(1, 0, {
    key: 'sunrise',
    label: copy.sunrise,
    time: data.timings.sunrise,
  });

  return (
    <Card style={styles.card} accessibilityLabel={copy.prayerTimes}>
      <View style={styles.head}>
        <Text style={styles.title}>{copy.prayerTimes}</Text>
        <Meta>{copy.prayerTimesHint}</Meta>
      </View>
      <View style={styles.grid}>
        {rows.map((row) => (
          <View key={row.key} style={styles.cell}>
            <Text style={styles.label}>{row.label}</Text>
            <Text style={styles.time}>{row.time}</Text>
          </View>
        ))}
      </View>
      <View style={styles.foot}>
        <Meta>{sourceLine}</Meta>
        {location.locationSource !== 'device' ? (
          <PressableScale
            accessibilityRole="button"
            onPress={() => void locate(true)}
            style={styles.locate}
          >
            <Text style={styles.locateText}>{copy.prayerTimesUseLocation}</Text>
          </PressableScale>
        ) : null}
      </View>
      {denied && location.locationSource !== 'device' ? (
        <Meta tone="negative">{copy.prayerTimesLocationDenied}</Meta>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  head: { gap: 2 },
  title: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    textAlign: 'right',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  cell: {
    backgroundColor: colors.borderSoft,
    borderRadius: 12,
    minWidth: '30%',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  label: {
    color: colors.muted,
    fontFamily: appFonts.ui,
    fontSize: typeScale.caption,
    textAlign: 'right',
  },
  foot: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    justifyContent: 'space-between',
  },
  locate: {
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingHorizontal: space.md,
    paddingVertical: 6,
  },
  locateText: {
    color: colors.accent,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.caption,
  },
  time: {
    color: colors.text,
    fontFamily: appFonts.uiBold,
    fontSize: typeScale.section,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
    writingDirection: 'ltr',
  },
});
