import { Redirect } from 'expo-router';

// Register is handled via the login screen's mode toggle
export default function RegisterRedirect() {
  return <Redirect href="/(auth)/login" />;
}
