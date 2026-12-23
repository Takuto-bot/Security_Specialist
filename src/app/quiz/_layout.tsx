import { Stack } from 'expo-router';
import { C } from '../../theme';

// 問題：始める前 → 答える（10問）→ 結果
export default function QuizLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }} />;
}
