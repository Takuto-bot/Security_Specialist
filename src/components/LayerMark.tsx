// 右上の4本線の印：今どの層かを示す。押すと第1段へ戻る
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, LAYER_BLUE } from '../theme';

export function LayerMark({ no, onPress }: { no: 1 | 2 | 3 | 4; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`4つの層の全体へ戻る（いまは第${no}層）`} onPress={onPress} style={s.wrap} hitSlop={6}>
      <View style={{ gap: 3 }}>
        {LAYER_BLUE.map((c, i) => {
          const on = 4 - i === no;
          return <View key={i} style={[s.bar, { backgroundColor: on ? C.acc : c, opacity: on ? 1 : 0.55 }]} />;
        })}
      </View>
      <Text style={s.text}>第{no}層</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  bar: { width: 22, height: 5, borderRadius: 2 },
  text: { fontSize: 12, color: C.sub },
});
