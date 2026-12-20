import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, T } from '../theme';
import { Crumbs, TopBar, type Crumb } from './ui';

/** まだ作っていない画面 */
export function Placeholder({ crumbs, title, lead, note, onBack }: { crumbs: Crumb[]; title: string; lead?: string; note: string; onBack?: () => void }) {
  const inset = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <TopBar onBack={onBack} />
      <ScrollView contentContainerStyle={s.body}>
        <Crumbs items={crumbs} />
        <Text style={[T.titleL, { color: C.ink }]}>{title}</Text>
        {lead && <Text style={[T.sub, { color: C.sub }]}>{lead}</Text>}
        <View style={s.card}>
          <Text style={[T.body, { color: C.sub }]}>{note}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  body: { paddingHorizontal: 20, gap: 4, paddingBottom: 40 },
  card: { marginTop: 20, backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 16 },
});
