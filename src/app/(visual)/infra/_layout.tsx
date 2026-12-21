import { Stack } from 'expo-router';
import { C } from '../../../theme';

// Infra の中は段を重ねて進む（第1段 → 層 → 要素）
export default function InfraLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />;
}
