import { router } from 'expo-router';
import { Placeholder } from '../components/Placeholder';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function Quiz() {
  return <Placeholder crumbs={[{ label: 'ホーム', onPress: back }, { label: '問題' }]} title="問題" lead="クイズを解いて、覚えたか確かめる" note="問題の画面はまだ作っていない。出し方と問題の中身は未決。" onBack={back} />;
}
