import { useWindowDimensions } from 'react-native';

/** 図の幅：画面の左右に20ずつ空ける。広い画面ではスマホの幅に収める */
export function useFigureWidth() {
  const { width } = useWindowDimensions();
  return Math.min(width, 430) - 40;
}
