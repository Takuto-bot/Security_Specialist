import { Redirect } from 'expo-router';

// 説明の画面は置かない。ホームの「10問」から、そのまま答える画面へ
export default function QuizStart() {
  return <Redirect href="/quiz/play" />;
}
