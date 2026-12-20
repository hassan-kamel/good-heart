import { Redirect } from 'expo-router';
import { LoadingBlock } from '../components/ui';
import { authClient } from '../lib/auth-client';
import { copy } from '../lib/copy';

export default function Index() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return <LoadingBlock label={copy.loading} />;
  }

  if (session) {
    return <Redirect href="/(app)/today" />;
  }

  return <Redirect href="/(auth)/sign-in" />;
}
