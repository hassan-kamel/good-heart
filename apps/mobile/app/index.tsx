import { Redirect } from 'expo-router';

/** No account and no sign-in: the app opens straight into Today. */
export default function Index() {
  return <Redirect href="/(app)/today" />;
}
