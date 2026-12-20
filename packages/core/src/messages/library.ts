/**
 * Content-key stubs for Phase 1. Full reviewed texts land after scholar sign-off.
 * Never pair a verse with an XP number at call sites.
 */
export type LibraryEntry = {
  key: string;
  context: string;
  /** Stub until scholar-reviewed texts ship. */
  reviewed: false;
};

export const MESSAGE_LIBRARY: readonly LibraryEntry[] = [
  { key: 'lvl.q29_69', context: 'level_up', reviewed: false },
  { key: 'lvl.bukhari_6502', context: 'level_up', reviewed: false },
  { key: 'tawbah.q39_53', context: 'tawbah', reviewed: false },
  { key: 'return.bukhari_7405', context: 'tawbah', reviewed: false },
  { key: 'tawbah.ibnmajah_4251', context: 'tawbah', reviewed: false },
  { key: 'qada.q11_114', context: 'tawbah', reviewed: false },
  { key: 'cons.bukhari_6464', context: 'consistency', reviewed: false },
  { key: 'cons.muslim_783', context: 'consistency', reviewed: false },
  { key: 'cons.q15_99', context: 'consistency', reviewed: false },
  { key: 'pray.q2_238', context: 'prayer', reviewed: false },
  { key: 'pray.bukhari_527', context: 'prayer', reviewed: false },
  { key: 'pray.muslim_233', context: 'prayer', reviewed: false },
  { key: 'jamaah.bukhari_645', context: 'jamaah', reviewed: false },
  { key: 'quran.tirmidhi_2910', context: 'quran', reviewed: false },
  { key: 'quran.q54_17', context: 'quran', reviewed: false },
  { key: 'quran.muslim_804', context: 'quran', reviewed: false },
  { key: 'dhikr.q13_28', context: 'dhikr', reviewed: false },
  { key: 'dhikr.q2_152', context: 'dhikr', reviewed: false },
  { key: 'dhikr.bukhari_6407', context: 'dhikr', reviewed: false },
  { key: 'dhikr.muslim_2137', context: 'dhikr', reviewed: false },
  { key: 'garden.q14_24', context: 'garden', reviewed: false },
  { key: 'fri.muslim_854', context: 'friday', reviewed: false },
  { key: 'hifz.kahf10.muslim_809', context: 'hifz', reviewed: false },
  { key: 'kahf.q18_10', context: 'kahf', reviewed: false },
  { key: 'quest.q99_7', context: 'quest', reviewed: false },
  { key: 'circle.q5_2', context: 'circle', reviewed: false },
  { key: 'circle.bukhari_481', context: 'circle', reviewed: false },
  { key: 'circle.muslim_2699', context: 'circle', reviewed: false },
  { key: 'excuse.bukhari_2996', context: 'excuse_nonsalah', reviewed: false },
  { key: 'haid.q2_286', context: 'exemption_owner', reviewed: false },
] as const;

export function libraryEntry(key: string): LibraryEntry | undefined {
  return MESSAGE_LIBRARY.find((e) => e.key === key);
}
