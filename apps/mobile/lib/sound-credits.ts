/**
 * Attribution for the recorded dhikr voices (see the credits screen). Both
 * clips come from Wikimedia Commons via Lingua Libre; CC licences require
 * naming the speaker and the licence.
 */
export type SoundCredit = {
  key: 'mashallah' | 'alhamdulillah';
  phrase: string;
  speaker: string;
  license: string;
  url: string;
};

export const SOUND_CREDITS: readonly SoundCredit[] = [
  {
    key: 'mashallah',
    phrase: 'ما شاء الله',
    speaker: 'Rashed Aljahdali',
    license: 'CC BY 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:LL-Q13955_(ara)-Rashed_Aljahdali-%D9%85%D8%A7_%D8%B4%D8%A7%D8%A1_%D8%A7%D9%84%D9%84%D9%87.wav',
  },
  {
    key: 'alhamdulillah',
    phrase: 'الحمد لله',
    speaker: 'AdrianAbdulBaha',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:LL-Q55633582_(ajp)-AdrianAbdulBaha-%D8%A7%D9%84%D8%AD%D9%85%D8%AF_%D9%84%D9%84%D9%87.wav',
  },
];
