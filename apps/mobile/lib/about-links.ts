/** The project's own pages, opened in the browser from the About screen. */
const REPO = 'https://github.com/hassan-kamel/soft-heart';

export const ABOUT_LINKS = [
  { key: 'website', url: 'https://hassan-kamel.github.io/soft-heart/' },
  { key: 'source', url: REPO },
  { key: 'issues', url: `${REPO}/issues` },
  { key: 'license', url: `${REPO}/blob/main/LICENSE` },
] as const;
