import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { NudgeScreen } from './src/features/nudge/NudgeScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <NudgeScreen />
    </SafeAreaProvider>
  );
}
