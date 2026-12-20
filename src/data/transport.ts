// トランスポート層の知識データ（情報設計図 docs/design/network-systems.md 5章）
// 説明文は仮。試験の観点での確認がまだ。
import type { Compare, CompareRow, Element, LayerData, Outside } from './types';

const r = (...c: string[]): CompareRow => ({ c });
const d = (...c: string[]): CompareRow => ({ c, d: true });
const cmp = (cols: string[], ...rows: CompareRow[]): Compare => ({ cols, rows });

const ADDR = cmp(['層', '宛先', '何を指すか'], r('アプリケーション', 'ドメイン名', 'サーバ（人が読む名前）'), d('トランスポート', 'ポート番号', '機器の中のアプリ'), d('インターネット', 'IPアドレス', 'ネットワーク上の機器'), r('インタフェース', 'MACアドレス', '隣の機器'));
const BOX = cmp(['層', '入れ物の名前', '付く宛先'], r('アプリケーション', 'メッセージ', 'ドメイン名'), d('トランスポート', 'セグメント', 'ポート番号'), d('インターネット', 'IPパケット', 'IPアドレス'), r('インタフェース', 'フレーム', 'MACアドレス'));
const TCP_UDP = cmp(['', 'TCP', 'UDP'], d('接続', 'する（コネクション型）', 'しない（コネクションレス型）'), d('届いたかの確認', 'する。来なければ再送', 'しない'), r('順番', '並べ直す', 'そのまま'), d('速さ', '遅め', '速い'), r('主な用途', 'Web・メール', 'DNS・動画・音声通話'));

const OUTSIDE: Record<string, Outside> = {
  o_app: { label: 'HTTP・DNS・メール', where: 'アプリケーション層', say: 'どのアプリのデータかは、ポート番号で区別する（HTTPS 443、DNS 53、SMTP 25…）。' },
  o_packet: { label: 'IPパケット', where: 'インターネット層', say: 'セグメントはIPパケットのデータとして入り、宛先のIPアドレスが付く。' },
};

const list: Element[] = [
  {
    id: 'port', label: 'ポート番号', kind: 'tech', group: 'A 宛先の特定',
    say: '機器の中の、どのアプリに届けるかを表す番号。',
    rel: ['ポート番号', '宛先として入る', 'セグメント'],
    links: [
      { type: 'move', to: 'segment', verb: '宛先として入る' },
      { type: 'leaf', label: 'ウェルノウンポート', verb: 'よく使う番号', say: '0〜1023番。決まったサービスが使う。HTTP 80、HTTPS 443、DNS 53、SMTP 25、POP3 110、IMAP4 143。' },
      { type: 'leaf', label: 'サブミッションポート', verb: '587番', say: 'メールソフトから送信サーバへ送るときの入口（587番）。SMTP-AUTHで送る人を確かめる。' },
      { type: 'term', label: 'ソケット', verb: 'IP＋ポート', say: 'IPアドレスとポート番号の組。どの機器の、どのアプリかが1つに決まる。', ex: '203.0.113.5:443', used: [{ label: 'NAT・NAPT（インターネット層）', to: 'nat' }] },
      { type: 'cmp', label: 'IPアドレス', verb: '層ごとの住所', go: { layer: 'インターネット層', label: 'IPアドレス', to: 'ipaddr' }, cmp: ADDR },
      { type: 'ext', label: 'NAPT', verb: 'ポートも付け替える', go: { layer: 'インターネット層', label: 'NAT・NAPT', to: 'nat' } },
      { type: 'ext', label: 'HTTP・DNS・メール', verb: '番号で区別', go: { layer: 'アプリケーション層', label: 'HTTP', to: 'http' } },
    ],
    structure: {
      kind: 'fields',
      modes: {
        番号の範囲: [
          { name: 'ウェルノウン', v: '0〜1023', say: '決まったサービスが使う番号。サーバはこの番号で待ち受ける。' },
          { name: '登録済み', v: '1024〜49151', say: 'メーカーなどが登録して使う番号。' },
          { name: '動的・プライベート', v: '49152〜65535', say: '端末の側が、そのつど空いている番号を選んで使う。' },
        ],
        送信元と宛先: [
          { name: '送信元ポート', v: '50000', say: '送った側のアプリの番号。端末は動的な番号を使う。返事はこの番号へ戻る。' },
          { name: '宛先ポート', v: '443', say: '届け先のアプリの番号。443ならHTTPS。' },
        ],
      },
    },
  },
  {
    id: 'segment', label: 'セグメント', kind: 'tech', group: 'B 入れ物',
    say: 'この層の入れ物。宛先のポート番号を付けて、データを包む。',
    rel: ['ポート番号', '宛先として入る', 'セグメント'],
    links: [
      { type: 'move', to: 'port', verb: '宛先として入る' },
      { type: 'move', to: 'tcp', verb: '包む' },
      { type: 'leaf', label: 'フラグ', verb: '何の合図か', say: 'SYN（接続したい）、ACK（受け取った）、FIN（終わりたい）、RST（強制的に切る）などの印。' },
      { type: 'cmp', label: 'UDPデータグラム', verb: 'UDPの入れ物',
        cmp: cmp(['', 'TCPセグメント', 'UDPデータグラム'], d('ヘッダの大きさ', '20バイト以上', '8バイト'), d('順番と確認の欄', 'ある', 'ない'), r('ポート番号', 'ある', 'ある')) },
      { type: 'cmp', label: 'パケット・フレーム', verb: '層ごとの呼び名', go: { layer: 'インターネット層', label: 'IPパケット', to: 'packet' }, cmp: BOX },
    ],
    structure: {
      kind: 'fields',
      modes: {
        TCPヘッダ: [
          { name: '送信元ポート', v: '50000', say: '送った側のアプリの番号。' },
          { name: '宛先ポート', v: '443', say: '届け先のアプリの番号。' },
          { name: 'シーケンス番号', v: '1001', say: 'データが何バイト目からかを表す番号。受け取った側は順番に並べ直せる。' },
          { name: '確認応答番号', v: '2001', say: '次に欲しいのは何バイト目か。ここまでは受け取った、という知らせ。' },
          { name: 'フラグ', v: 'SYN・ACK・FIN…', say: '何の合図か。接続・切断のやりとりで使う。' },
          { name: 'ウィンドウサイズ', v: '65535', say: '確認を待たずに受け取れる量。ウィンドウ制御で使う。' },
        ],
      },
    },
  },
  {
    id: 'tcp', label: 'TCP', kind: 'proto', group: 'C 届け方の種類',
    formal: ['Transmission Control Protocol', '伝送制御プロトコル'],
    say: '接続してから送り、届いたか確かめて、確実に届ける。',
    rel: ['TCP', '包む', 'セグメント'],
    links: [
      { type: 'move', to: 'segment', verb: '包む' },
      { type: 'move', to: 'conn', verb: '接続する' },
      { type: 'move', to: 'ack', verb: '確かめる' },
      { type: 'move', to: 'window', verb: 'まとめて送る' },
      { type: 'move', to: 'congestion', verb: '混んだら減らす' },
      { type: 'cmp', to: 'udp', verb: '速さを取る', cmp: TCP_UDP },
      { type: 'crypto', label: 'TLS', verb: 'の上で暗号化', say: 'TCPの上で、やりとりを暗号化する（HTTPSなど）。Crypto & Identity で扱う。' },
    ],
    motion: {
      actors: ['クライアント', 'サーバ'],
      steps: [
        { a: [[0, 1, 'SYN']], say: '「接続したい」と送る。' },
        { a: [[1, 0, 'SYN＋ACK']], say: 'サーバが「受け取った。こちらからも」と返す。' },
        { a: [[0, 1, 'ACK']], say: '「受け取った」と返して接続ができる（3ウェイハンドシェイク）。' },
        { a: [[0, 1, 'データ'], [1, 0, 'ACK']], say: 'データを送るたびに、受け取った知らせ（ACK）が返る。来なければ送り直す。' },
        { a: [[0, 1, 'FIN'], [1, 0, 'ACK']], say: '終わるときはFINを送り、お互いに確かめて切る。' },
      ],
    },
  },
  {
    id: 'udp', label: 'UDP', kind: 'proto', group: 'C 届け方の種類',
    formal: ['User Datagram Protocol', 'ユーザデータグラムプロトコル'],
    say: '接続も確認もせずに送る。そのぶん速い。',
    rel: ['UDP', '包む', 'セグメント'],
    links: [
      { type: 'move', to: 'segment', verb: '包む' },
      { type: 'leaf', label: '用途', verb: '速さが大事なもの', say: 'DNSの問い合わせ（53番）、動画の配信、音声通話、NTP（123番）、DHCP。少し欠けても速さが大事なもの。' },
      { type: 'cmp', to: 'tcp', verb: '確実さを取る', cmp: TCP_UDP },
      { type: 'move', to: 'quic', verb: 'の上で動く' },
    ],
    compare: TCP_UDP,
  },
  {
    id: 'quic', label: 'QUIC', kind: 'proto', group: 'C 届け方の種類',
    formal: ['QUIC', 'HTTP/3のために作られた届け方'],
    say: 'UDPの上で、TCPとTLSの働きをまとめて速くした。',
    rel: ['QUIC', '上で動く', 'UDP'],
    links: [
      { type: 'move', to: 'udp', verb: '上で動く' },
      { type: 'ext', label: 'HTTP/3', verb: 'が使う', go: { layer: 'アプリケーション層', label: 'HTTP', to: 'http' } },
      { type: 'crypto', label: 'TLS 1.3', verb: '中に入っている', say: 'QUICは、TLS 1.3の暗号化を最初から組み込んでいる。Crypto & Identity で扱う。' },
    ],
    compare: cmp(['', 'TCP＋TLS', 'QUIC'], d('使う届け方', 'TCP', 'UDP'), d('始めるまでの往復', 'TCPで1回＋TLSで1回', 'まとめて1回（2回目からは0回）'), d('1つの遅れ', 'ほかも止まる', 'ほかは止まらない'), r('暗号化', 'TLSを別に使う', '最初から入っている')),
  },
  {
    id: 'conn', label: 'コネクション管理', kind: 'tech', group: 'E 確実に届ける仕組み',
    say: '送る前に接続を作り、終わったら切る。',
    rel: ['TCP', '確実に届ける', 'コネクション管理'],
    links: [
      { type: 'move', to: 'tcp', verb: 'の仕組み' },
      { type: 'leaf', label: 'SYN・ACK・FIN', verb: '合図の印', say: 'SYN＝接続したい、ACK＝受け取った、FIN＝終わりたい。セグメントのフラグに立てる。' },
      { type: 'term', label: 'コネクション型', verb: '接続してから', say: '先に相手と接続を作ってから送る方式（TCP）。作らずに送るのはコネクションレス型（UDP）。', used: [{ label: 'UDP（コネクションレス型）', to: 'udp' }] },
    ],
    motion: {
      actors: ['クライアント', 'サーバ'],
      steps: [
        { a: [[0, 1, 'SYN']], say: 'クライアントが「接続したい」とSYNを送る。' },
        { a: [[1, 0, 'SYN＋ACK']], say: 'サーバが、受け取ったACKと、自分からのSYNを返す。' },
        { a: [[0, 1, 'ACK']], say: 'クライアントがACKを返す。3回のやりとりで接続ができる（3ウェイハンドシェイク）。' },
        { a: [[0, 1, 'FIN'], [1, 0, 'ACK']], say: '終わるときはFINを送り、ACKをもらう。' },
        { a: [[1, 0, 'FIN'], [0, 1, 'ACK']], say: '相手からもFINが来て、ACKを返して切れる。' },
      ],
    },
  },
  {
    id: 'ack', label: '確認応答・再送', kind: 'tech', group: 'E 確実に届ける仕組み',
    say: '受け取ったら知らせを返し、来なければ送り直す。',
    rel: ['TCP', '確実に届ける', '確認応答・再送'],
    links: [
      { type: 'move', to: 'tcp', verb: 'の仕組み' },
      { type: 'leaf', label: 'シーケンス番号・確認応答番号', verb: '番号で確かめる', say: 'シーケンス番号はデータが何バイト目からか、確認応答番号は次に欲しいのが何バイト目か。' },
      { type: 'term', label: 'タイムアウト', verb: '待つ時間', say: '決めた時間がたっても返事が来ないこと。TCPはこれで再送する。', used: [{ label: 'ログイン状態（Cookie・セッション）', to: 'cookie' }] },
    ],
    motion: {
      actors: ['送る側', '受ける側'],
      steps: [
        { a: [[0, 1, '1〜1000バイト']], say: 'データを送る。シーケンス番号は1。' },
        { a: [[1, 0, 'ACK 1001']], say: '「1000まで受け取った。次は1001」と返す。' },
        { a: [[0, 1, '1001〜（途中で消える）']], say: '次のデータが、途中で消えてしまった。' },
        { a: [[0, 1, '1001〜（再送）']], say: '確認応答が来ないまま時間切れ（タイムアウト）。もう一度送る。' },
        { a: [[1, 0, 'ACK 2001']], say: '今度は届き、確認応答が返る。' },
      ],
    },
  },
  {
    id: 'window', label: 'ウィンドウ制御', kind: 'tech', group: 'E 確実に届ける仕組み',
    say: '確認応答を待たずに、まとめて送る量を決める。',
    rel: ['TCP', '確実に届ける', 'ウィンドウ制御'],
    links: [
      { type: 'move', to: 'tcp', verb: 'の仕組み' },
      { type: 'leaf', label: 'ウィンドウサイズ', verb: 'まとめて送る量', say: '確認応答を待たずに送ってよい量。受ける側が「これだけ受け取れる」とセグメントに書いて伝える。' },
      { type: 'term', label: 'フロー制御', verb: '受ける側に合わせる', say: '受ける側の処理が追いつくように、送る量を調整すること。ウィンドウ制御はその方法の1つ。', used: [{ label: '輻輳制御（ネットワークに合わせる）', to: 'congestion' }] },
    ],
    motion: {
      actors: ['送る側', '受ける側'],
      steps: [
        { a: [[0, 1, '1・2・3']], say: 'ウィンドウサイズが3なら、確認応答を待たずに3つ続けて送る。' },
        { a: [[1, 0, 'ACK（まとめて）']], say: '受け取った知らせが返ると、そのぶん次を送れる。1つずつ待つより速い。' },
        { a: [[1, 0, 'ウィンドウ 1']], say: '受ける側が忙しいと、小さいウィンドウサイズを伝えてくる。' },
        { a: [[0, 1, '4']], say: '送る側は量を減らして、受ける側に合わせる（フロー制御）。' },
      ],
    },
  },
  {
    id: 'congestion', label: '輻輳制御', kind: 'tech', group: 'E 確実に届ける仕組み',
    say: 'ネットワークが混んでいると感じたら、送る量を減らす。',
    rel: ['TCP', '確実に届ける', '輻輳制御'],
    links: [
      { type: 'move', to: 'tcp', verb: 'の仕組み' },
      { type: 'leaf', label: 'スロースタート', verb: '少しずつ増やす', say: '最初は少しだけ送り、確認応答が返るたびに送る量を倍々に増やす。' },
      { type: 'cmp', to: 'window', verb: '合わせる相手',
        cmp: cmp(['', 'ウィンドウ制御', '輻輳制御'], d('合わせる相手', '受ける側', 'ネットワーク'), r('量を決めるもの', '受ける側が伝えるウィンドウサイズ', '送る側が見積もる量'), d('減らすきっかけ', '受ける側が忙しい', '確認応答が来ない・遅れる')) },
    ],
    motion: {
      actors: ['送る側', 'ネットワーク', '受ける側'],
      steps: [
        { a: [[0, 2, '1つ']], say: 'スロースタート。最初は1つだけ送る。' },
        { a: [[0, 2, '2つ・4つ…']], say: '確認応答が返るたびに、送る量を倍に増やす。' },
        { a: [[0, 1, '消える']], say: '混んでいて届かない。確認応答が来ない。' },
        { a: [[0, 2, '減らして送る']], say: '混んでいると考えて送る量を減らし、また少しずつ増やす。' },
      ],
    },
  },
];

/* ---------- 第2段のマップ ---------- */
export const transport: LayerData = {
  elements: list,
  outside: OUTSIDE,
  map: {
    h: 620,
    top: 'アプリケーション層から届く',
    bottom: '↓ インターネット層へ渡す',
    aria: 'トランスポート層の荷物の通り道。アプリのデータにポート番号を付け、TCPかUDPでセグメントに包んで、インターネット層へ渡す',
    nodes: {
      o_app: { x: 175, y: 46, w: 132, h: 30, out: true, pill: true },
      port: { x: 175, y: 140, w: 124, h: 46, key: true },
      tcp: { x: 82, y: 236, w: 60, h: 36 },
      udp: { x: 268, y: 236, w: 60, h: 36 },
      quic: { x: 306, y: 160, w: 64, h: 32 },
      segment: { x: 175, y: 300, w: 104, h: 40 },
      conn: { x: 76, y: 384, w: 124, h: 28, pill: true, fs: 13 },
      ack: { x: 76, y: 418, w: 116, h: 28, pill: true, fs: 13 },
      window: { x: 76, y: 452, w: 108, h: 28, pill: true, fs: 13 },
      congestion: { x: 76, y: 482, w: 72, h: 22, pill: true, fs: 11 },
      o_packet: { x: 175, y: 592, w: 96, h: 30, out: true, pill: true },
    },
    ranges: [
      { id: 'sure', x: 6, y: 346, w: 140, h: 154, label: '確実に届ける仕組み', members: ['conn', 'ack', 'window', 'congestion'] },
      { id: 'norelay', x: 214, y: 420, w: 128, h: 44, label: '中継なし（端末どうし）', members: [] },
    ],
    edges: [
      { id: 't1', from: 'o_app', to: 'port', p: [[175, 62], [175, 115]], lab: '番号で区別される', lx: 183, ly: 82, a: 'start', cap: '443・53・25…' },
      { id: 't2', from: 'port', to: 'segment', p: [[175, 164], [175, 278]], lab: '宛先として入る', lx: 167, ly: 192, a: 'end' },
      { id: 't3', from: 'segment', to: 'o_packet', p: [[175, 321], [175, 574]], lab: '包まれる', lx: 183, ly: 520, a: 'start' },
      { id: 't4', from: 'tcp', to: 'segment', p: [[100, 255], [128, 280]], lab: '包む', lx: 122, ly: 258, a: 'start' },
      { id: 't5', from: 'udp', to: 'segment', p: [[250, 255], [222, 280]], lab: '包む', lx: 228, ly: 258, a: 'end' },
      { id: 't6', from: 'quic', to: 'udp', p: [[298, 177], [280, 217]], lab: 'の上で動く', lx: 282, ly: 196, a: 'end', side: true },
      { id: 't7', from: 'tcp', to: 'sure', p: [[82, 255], [82, 344]], lab: '確実に届ける', lx: 74, ly: 304, a: 'end' },
    ],
    notes: [{ x: 300, y: 276, t: '仕組みを持たない', a: 'middle', near: 'udp' }, { x: 300, y: 292, t: '＝速い', a: 'middle', near: 'udp' }],
    // TCPとUDPで交互に通る
    roads: [
      { pts: [[175, 24], [175, 140], [82, 236], [175, 300], [175, 600]], via: ['o_app', 'port', 'tcp', 'segment', 'o_packet'] },
      { pts: [[175, 24], [175, 140], [268, 236], [175, 300], [175, 600]], via: ['o_app', 'port', 'udp', 'segment', 'o_packet'] },
    ],
  },
};
