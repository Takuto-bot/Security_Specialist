import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, TAB_BAR_H, T } from '../theme';

const Ctx = createContext<(msg: string) => void>(() => {});

/** まだ画面がない所を押したときの一言 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      {msg && (
        <View pointerEvents="none" style={s.wrap} accessibilityLiveRegion="polite">
          <Text style={s.text}>{msg}</Text>
        </View>
      )}
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 20, right: 20, bottom: TAB_BAR_H + 16, backgroundColor: C.line, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14 },
  text: { ...T.sub, color: C.ink },
});
