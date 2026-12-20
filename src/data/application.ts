// アプリケーション層の知識データ（情報設計図 docs/design/network-systems.md 6章）
// 説明文は仮。試験の観点での確認がまだ。
import type { Compare, CompareRow, Element, Outside } from './types';

const r = (...c: string[]): CompareRow => ({ c });
const d = (...c: string[]): CompareRow => ({ c, d: true });
const cmp = (cols: string[], ...rows: CompareRow[]): Compare => ({ cols, rows });

export const OUTSIDE: Record<string, Outside> = {
  browser: { label: 'ブラウザ', where: '使う人の道具', say: 'Webページを見るための道具。層の要素ではなく、HTTPを使う側として出す。' },
  mailer: { label: 'メールソフト', where: '使う人の道具', say: 'メールを書いて送り、受け取って読むための道具。層の要素ではなく、メールを使う側として出す。' },
  tcpudp: { label: 'TCP・UDP', where: 'トランスポート層', say: 'メッセージはポート番号を付けてTCPかUDPに包まれ、下の層へ渡る（HTTPS 443、SMTP 25、DNS 53…）。' },
  ip: { label: 'IPアドレス', where: 'インターネット層', say: 'ネットワーク上の機器の番号。DNSがドメイン名から調べる答えであり、DHCPが配るもの。' },
};

const list: Element[] = [
  {
    id: 'domain', label: 'ドメイン名', kind: 'tech', group: 'A 宛先の特定',
    say: 'サーバを、人が読める名前で指す。',
    rel: ['HTTP', 'URLで指定', 'ドメイン名'],
    links: [
      { type: 'move', to: 'dns', verb: 'IPに変換' },
      { type: 'term', label: 'FQDN', verb: '省略しない形', say: 'ホスト名からTLDまで、省略せずに書いた名前（www.example.co.jp）。', used: [{ label: 'DNS', to: 'dns' }, { label: 'サーバ証明書（②）' }] },
      { type: 'leaf', label: 'TLD', verb: 'いちばん右', say: 'ドメイン名のいちばん右の部分（.jp、.com など）。トップレベルドメイン。' },
      { type: 'leaf', label: 'URL', verb: 'の中にある', say: 'URLの「//」の後ろから次の「/」までが、ホスト名つきのドメイン名。', ex: 'https://www.example.co.jp/index.html' },
      { type: 'leaf', label: 'メールアドレス', verb: '@の後ろ', say: 'メールアドレスの @ の後ろがドメイン名。', ex: 'user@example.co.jp' },
      { type: 'cmp', label: 'IPアドレス', verb: '層ごとの住所', go: { layer: 'インターネット層', label: 'IPアドレス' },
        cmp: cmp(['層', '宛先', '何を指すか'], d('アプリケーション', 'ドメイン名', 'サーバ（人が読む名前）'), r('トランスポート', 'ポート番号', '機器の中のアプリ'), d('インターネット', 'IPアドレス', 'ネットワーク上の機器'), r('インタフェース', 'MACアドレス', '隣の機器')) },
    ],
    structure: {
      kind: 'fqdn',
      parts: [
        { t: 'www', name: 'ホスト名', say: 'サーバそのものの名前。同じドメインの中で、Webサーバなら www のように付ける。' },
        { t: 'example', name: '組織の名前', say: '組織が登録した名前。ここまで決まると、どこのサーバかが分かる。' },
        { t: 'co', name: '第2レベル', say: '組織の種類。co は企業、ac は大学、go は政府機関。' },
        { t: 'jp', name: 'TLD', say: 'いちばん上の階層。国（jp）や種類（com）を表す。右へ行くほど上の階層になる。' },
      ],
      foot: '右ほど上の階層。ホスト名からTLDまで全部書いたものがFQDN',
    },
  },
  {
    id: 'message', label: 'メッセージ', kind: 'tech', group: 'B 入れ物',
    say: 'やりとりする中身。ヘッダと本文でできている。',
    rel: ['ドメイン名', '宛先として入る', 'メッセージ'],
    links: [
      { type: 'move', to: 'http', verb: 'が送る' },
      { type: 'move', to: 'mail', verb: 'が送る' },
      { type: 'leaf', label: 'メソッド', verb: '1行目（頼む）', say: 'リクエストの1行目に書く、サーバへの頼み方。GET（取得）、POST（送信）、PUT（置き換え）、DELETE（削除）。' },
      { type: 'leaf', label: 'ステータスコード', verb: '1行目（答える）', say: 'レスポンスの1行目に書く結果の番号。200 成功、301 移動した、404 見つからない、500 サーバのエラー。' },
      { type: 'term', label: 'ヘッダ', verb: '付け足す情報', say: '本文の前に付ける管理用の情報。HTTPなら Host、Cookie、Content-Type など。', used: [{ label: 'セグメント（トランスポート層）' }, { label: 'IPパケット（インターネット層）' }] },
      { type: 'cmp', label: 'セグメント', verb: '層ごとの呼び名', go: { layer: 'トランスポート層', label: 'セグメント' },
        cmp: cmp(['層', '入れ物の名前', '付く宛先'], d('アプリケーション', 'メッセージ', 'ドメイン名'), d('トランスポート', 'セグメント', 'ポート番号'), r('インターネット', 'IPパケット', 'IPアドレス'), r('インタフェース', 'フレーム', 'MACアドレス')) },
      { type: 'crypto', label: 'TLS', verb: '暗号化して送る', say: 'メッセージを暗号化して運ぶ（HTTPS）。Crypto & Identity で扱う。' },
    ],
    structure: {
      kind: 'fields',
      modes: {
        リクエスト: [
          { name: '開始行', v: 'GET /index.html HTTP/1.1', say: 'メソッド（GET）と、欲しいもののURL。何をしてほしいかを書く。' },
          { name: 'ヘッダ', v: 'Host: www.example.jp', say: '付け足す情報。Host に宛先のドメイン名が入る。Cookie もここで送る。' },
          { name: '空行', v: '（空の1行）', say: 'ここまでがヘッダ、という区切り。' },
          { name: '本文', v: '（GETはなし）', say: '送りたいデータ。フォームの入力などはPOSTの本文で送る。' },
        ],
        レスポンス: [
          { name: '開始行', v: 'HTTP/1.1 200 OK', say: 'ステータスコード（200）。頼まれたことの結果を番号で返す。' },
          { name: 'ヘッダ', v: 'Content-Type: text/html', say: '付け足す情報。本文の種類や、Set-Cookie で渡すCookieが入る。' },
          { name: '空行', v: '（空の1行）', say: 'ここまでがヘッダ、という区切り。' },
          { name: '本文', v: '<html>…</html>', say: '頼まれた中身。WebページならHTML。' },
        ],
      },
    },
  },
  {
    id: 'http', label: 'HTTP', kind: 'proto', group: 'C 利用するサービス',
    formal: ['HyperText Transfer Protocol', 'ハイパーテキスト転送プロトコル'],
    say: 'Webのページやデータをやりとりする。',
    rel: ['ブラウザ', '使う', 'HTTP'],
    links: [
      { type: 'move', to: 'domain', verb: 'URLで指定' },
      { type: 'move', to: 'message', verb: '送る' },
      { type: 'move', to: 'cookie', verb: '状態を覚える' },
      { type: 'move', to: 'proxy', verb: '間に入る' },
      { type: 'cmp', label: 'HTTP/2・HTTP/3', verb: '版の違い',
        cmp: cmp(['', 'HTTP/1.1', 'HTTP/2', 'HTTP/3'], d('下の層', 'TCP', 'TCP', 'QUIC（UDP）'), d('同時に送る', '1つずつ', '1本の接続で並行', '並行。1つの遅れが他を止めない'), r('形式', 'テキスト', 'バイナリ', 'バイナリ')) },
      { type: 'ext', label: 'QUIC', verb: 'HTTP/3が使う', go: { layer: 'トランスポート層', label: 'QUIC' } },
      { type: 'crypto', label: 'HTTPS', verb: 'TLSで暗号化', say: 'HTTPをTLSで暗号化したもの（ポート443）。Crypto & Identity で扱う。' },
    ],
    motion: {
      actors: ['ブラウザ', 'Webサーバ'],
      steps: [
        { a: [[0, 1, 'GET /index.html']], say: 'ブラウザが、メソッドとURLを書いたリクエストを送る。' },
        { a: [[1, 0, '200 OK ＋ HTML']], say: 'サーバが、ステータスコードと本文（HTML）を返す。' },
        { a: [[0, 1, 'GET /logo.png']], say: 'ページに要る画像なども、もう一度頼む。1回ごとのやりとりは独立している（ステートレス）。' },
        { a: [[1, 0, '200 OK ＋ 画像']], say: '頼んだぶんだけ返ってくる。前のやりとりは覚えていない。' },
      ],
    },
  },
  {
    id: 'mail', label: 'メール', kind: 'proto', group: 'C 利用するサービス',
    formal: ['SMTP・POP3・IMAP4', '送るのはSMTP、受け取るのはPOP3かIMAP4'],
    say: 'メッセージを、相手のメールサーバまで届ける。',
    rel: ['メールソフト', '使う', 'メール'],
    links: [
      { type: 'move', to: 'domain', verb: '@の後ろ' },
      { type: 'move', to: 'message', verb: '送る' },
      { type: 'move', to: 'dns', verb: 'MXを調べる' },
      { type: 'cmp', label: 'SMTP・POP3・IMAP4', verb: '送る・受け取る',
        cmp: cmp(['', 'SMTP', 'POP3', 'IMAP4'], r('役目', '送る・中継する', '受け取る', '受け取る'), d('メールの置き場所', '―', '端末に持ってくる', 'サーバに置いたまま'), r('ポート番号', '25（中継）・587', '110', '143')) },
      { type: 'ext', label: 'サブミッションポート', verb: '587番で送る', go: { layer: 'トランスポート層', label: 'ポート番号' } },
      { type: 'crypto', label: 'S/MIME・SMTP-AUTH', verb: '暗号化・認証', say: 'S/MIMEはメールの暗号化と署名、SMTP-AUTHは送る人の認証。Crypto & Identity で扱う。' },
    ],
    motion: {
      actors: ['送る人', '送信サーバ', '受信サーバ', '受ける人'],
      steps: [
        { a: [[0, 1, 'SMTP（587）']], say: 'メールソフトから自分のメールサーバへ送る。送る人用の入口はサブミッションポート587。' },
        { a: [[1, 2, 'SMTP（25）']], say: 'サーバどうしで中継する。相手のサーバは、@の後ろのドメイン名からDNSのMXレコードで調べる。' },
        { a: [[2, 3, 'POP3・IMAP4']], say: '受ける人がサーバから取り出す。POP3は端末に持ってくる、IMAP4はサーバに置いたまま見る。' },
      ],
    },
  },
  {
    id: 'proxy', label: 'プロキシ', kind: 'tech', group: 'D 中継',
    say: '利用者とサーバの間に入って、代わりにやりとりする。',
    rel: ['プロキシ', '受け渡す', 'メッセージ'],
    links: [
      { type: 'move', to: 'message', verb: '受け渡す' },
      { type: 'move', to: 'http', verb: '間に入る' },
      { type: 'term', label: 'キャッシュ', verb: '取ったものを覚える', say: '一度取ってきたものを手元に覚えておき、次は取りに行かずに返すこと。', used: [{ label: 'DNS（キャッシュDNSサーバ）', to: 'dns' }, { label: 'ARPキャッシュ（インタフェース層）' }] },
      { type: 'cmp', to: 'lb', verb: '同じ位置',
        cmp: cmp(['', 'リバースプロキシ', 'ロードバランサー'], d('主な目的', 'サーバの代わりに受ける', '負荷を分ける'), r('置く所', 'サーバの前', 'サーバの前'), d('得意なこと', 'キャッシュ・サーバを隠す', '複数のサーバへ振り分ける')) },
    ],
    compare: cmp(['', 'フォワードプロキシ', 'リバースプロキシ'], d('置く所', '利用者の側', 'サーバの側'), d('誰の代わり', '利用者', 'サーバ'), r('主な目的', '社内からのWeb閲覧をまとめる・制限する', 'サーバを隠す・負荷を減らす・キャッシュ'), r('例', '社内のWebプロキシ', 'WAF、CDN')),
  },
  {
    id: 'lb', label: 'ロードバランサー', kind: 'tech', group: 'D 中継',
    say: '届いたリクエストを、複数のサーバへ振り分ける。',
    rel: ['ロードバランサー', '受け渡す', 'メッセージ'],
    links: [
      { type: 'move', to: 'message', verb: '受け渡す' },
      { type: 'move', to: 'proxy', verb: '同じ位置' },
      { type: 'leaf', label: '振り分け方式', verb: '決め方', say: '順番に回す（ラウンドロビン）、接続の少ないサーバへ（最小コネクション）、重みを付ける（重み付け）など。' },
      { type: 'term', label: 'セッション維持', verb: '同じ人は同じサーバへ', say: '同じ利用者のリクエストを、同じサーバへ送り続けること。ログイン状態をサーバが持っているときに要る。', used: [{ label: 'Cookie・セッション', to: 'cookie' }] },
      { type: 'cmp', label: 'DNSラウンドロビン', verb: 'DNSで分ける',
        cmp: cmp(['', 'ロードバランサー', 'DNSラウンドロビン'], r('振り分ける所', '専用の機器', 'DNSの答え（IPを順番に返す）'), d('止まったサーバ', '外せる（ヘルスチェック）', '答え続けてしまう'), d('セッション維持', 'できる', 'できない')) },
    ],
    motion: {
      actors: ['利用者', 'LB', 'サーバ1', 'サーバ2'],
      steps: [
        { a: [[0, 1, 'リクエスト'], [1, 2, '1へ']], say: 'LBが受け取り、サーバ1へ渡す。' },
        { a: [[0, 1, '次のリクエスト'], [1, 3, '2へ']], say: '次はサーバ2へ。順番に回すのがラウンドロビン。' },
        { a: [[1, 2, '応答なし'], [1, 3, '2だけへ']], say: '定期的に生きているか確かめ（ヘルスチェック）、止まったサーバには送らない。' },
      ],
    },
  },
  {
    id: 'dns', label: 'DNS', kind: 'proto', group: 'E 通信を支えるサービス',
    formal: ['Domain Name System', 'ドメインネームシステム'],
    say: 'ドメイン名から、IPアドレスを調べる。',
    rel: ['DNS', 'IPに変換', 'ドメイン名'],
    links: [
      { type: 'move', to: 'domain', verb: 'IPに変換' },
      { type: 'ext', label: 'IPアドレス', verb: '答え', go: { layer: 'インターネット層', label: 'IPアドレス' } },
      { type: 'leaf', label: 'Aレコード・MXレコード', verb: '答えの種類', say: 'A＝IPv4アドレス、AAAA＝IPv6アドレス、MX＝メールを受け取るサーバ、CNAME＝別名、NS＝担当の権威DNSサーバ。' },
      { type: 'cmp', label: 'キャッシュと権威', verb: '2種類のサーバ',
        cmp: cmp(['', 'キャッシュDNSサーバ', '権威DNSサーバ'], d('役目', '代わりに調べて覚える', '自分の担当の答えを持つ'), d('聞いてくる相手', '利用者の端末', 'キャッシュDNSサーバ'), r('置く所', '社内・プロバイダ', 'ドメインの持ち主')) },
      { type: 'cmp', label: 'ARP', verb: '似た仕組み', go: { layer: 'インタフェース層', label: 'ARP' },
        cmp: cmp(['', 'DNS', 'ARP'], d('調べるもの', '名前 → IPアドレス', 'IPアドレス → MACアドレス'), d('聞き方', 'サーバに聞く', '全員に聞く（ブロードキャスト）'), r('層', 'アプリケーション層', 'ネットワークインタフェース層')) },
      { type: 'crypto', label: 'DNSSEC', verb: '答えに署名', say: 'DNSの答えに署名を付け、本物か確かめられるようにする。Crypto & Identity で扱う。' },
    ],
    motion: {
      actors: ['端末', 'キャッシュDNS', 'ルート', '.jp', 'example.jp'],
      steps: [
        { a: [[0, 1, 'www.example.jp は？']], say: '端末は、いつも使うキャッシュDNSサーバに聞く。' },
        { a: [[1, 2, '聞く'], [2, 1, '.jp はあちら']], say: '知らなければ、いちばん上のルートサーバから順にたどる。' },
        { a: [[1, 3, '聞く'], [3, 1, 'example.jp はあちら']], say: '.jp の担当サーバが、次の担当を教える。' },
        { a: [[1, 4, '聞く'], [4, 1, 'IPアドレス']], say: 'example.jp の権威DNSサーバが、IPアドレスを答える。' },
        { a: [[1, 0, 'IPアドレス（覚える）']], say: 'キャッシュDNSサーバは答えを覚えておき、次からはすぐ返す。' },
      ],
    },
  },
  {
    id: 'dhcp', label: 'DHCP', kind: 'proto', group: 'E 通信を支えるサービス',
    formal: ['Dynamic Host Configuration Protocol', '動的ホスト構成プロトコル'],
    say: 'つないだ端末に、IPアドレスを自動で配る。',
    rel: ['DHCP', '配る', 'IPアドレス'],
    links: [
      { type: 'ext', label: 'IPアドレス', verb: '配る', go: { layer: 'インターネット層', label: 'IPアドレス' } },
      { type: 'leaf', label: 'リース期間', verb: '貸す期間', say: '配ったIPアドレスを使ってよい期間。切れる前に端末が延長を頼む。' },
      { type: 'leaf', label: '一緒に配るもの', verb: '設定もまとめて', say: 'IPアドレスと一緒に、サブネットマスク、デフォルトゲートウェイ、DNSサーバのアドレスも配る。' },
      { type: 'term', label: 'ブロードキャスト', verb: '全員に聞く', say: '同じネットワークの全員に届く送り方。DHCPは最初、自分のIPアドレスもサーバの場所も知らないので全員に聞く。', used: [{ label: 'ARP（インタフェース層）' }] },
    ],
    motion: {
      actors: ['端末', 'DHCPサーバ'],
      steps: [
        { a: [[0, 1, 'DISCOVER（全員へ）']], say: '端末が「DHCPサーバはいますか」と全員に聞く（ブロードキャスト）。' },
        { a: [[1, 0, 'OFFER']], say: 'サーバが、使ってよいIPアドレスを提案する。' },
        { a: [[0, 1, 'REQUEST']], say: '端末が「それを使います」と伝える。' },
        { a: [[1, 0, 'ACK']], say: 'サーバが承認し、リース期間なども伝える。ここから使える。' },
      ],
    },
  },
  {
    id: 'ntp', label: 'NTP', kind: 'proto', group: 'E 通信を支えるサービス',
    formal: ['Network Time Protocol', 'ネットワークタイムプロトコル'],
    say: '機器の時計を、時刻サーバに合わせる。',
    rel: ['端末の時計', '合わせる', '時刻サーバ'],
    links: [
      { type: 'leaf', label: 'ストラタム', verb: '元からの段数', say: '原子時計などの元が0、そこから直接合わせたサーバが1…と数える。小さいほど元に近い。' },
      { type: 'leaf', label: 'ずれると困ること', verb: 'なぜ合わせる', say: 'ログの前後関係が分からなくなる。証明書の有効期限や、Kerberos認証の判定を間違える。' },
      { type: 'ext', label: 'UDP', verb: '123番で送る', go: { layer: 'トランスポート層', label: 'UDP' } },
    ],
    motion: {
      actors: ['端末', 'NTPサーバ'],
      steps: [
        { a: [[0, 1, '今は何時？']], say: '送った時刻を書いて、時刻サーバに問い合わせる。' },
        { a: [[1, 0, '時刻']], say: 'サーバが時刻を返す。往復にかかった時間を差し引いて、時計のずれを直す。' },
      ],
    },
  },
  {
    id: 'cookie', label: 'Cookie・セッション', kind: 'tech', group: 'F Webの仕組み',
    say: '覚えないHTTPに、同じ人だと分かる仕組みを足す。',
    rel: ['Cookie・セッション', '状態を覚える', 'HTTP'],
    links: [
      { type: 'move', to: 'http', verb: '状態を覚える' },
      { type: 'move', to: 'lb', verb: '同じサーバへ' },
      { type: 'leaf', label: 'セッションID', verb: '中に入る番号', say: 'サーバが利用者ごとに付ける番号。Cookieに入れて渡す。', ex: 'Set-Cookie: SID=a8f3…' },
      { type: 'leaf', label: 'Cookieの属性', verb: '送り方の決まり', say: 'Secure（HTTPSのときだけ送る）、HttpOnly（JavaScriptから読めない）、Expires（有効期限）など。' },
      { type: 'term', label: 'ステートレス', verb: 'HTTPは覚えない', say: '1回ごとのやりとりが独立していて、前のことを覚えていない性質。HTTPがこれなので、Cookieで補う。', used: [{ label: 'HTTP', to: 'http' }] },
      { type: 'ext', label: 'Webアプリ', verb: 'で使う', go: { layer: 'Development', label: 'Webアプリ' } },
    ],
    motion: {
      actors: ['ブラウザ', 'Webサーバ'],
      steps: [
        { a: [[0, 1, 'POST /login']], say: 'ログインの情報を送る。' },
        { a: [[1, 0, 'Set-Cookie: SID=a8f3']], say: 'サーバがセッションIDを作り、Cookieで渡す。' },
        { a: [[0, 1, 'Cookie: SID=a8f3']], say: 'ブラウザは、次のリクエストから自動でCookieを送り返す。' },
        { a: [[1, 0, 'あなたのページ']], say: 'サーバはIDで同じ人だと分かり、ログインしたままにできる。' },
      ],
    },
  },
  {
    id: 'api', label: 'API', kind: 'tech', group: 'F Webの仕組み',
    formal: ['Application Programming Interface', 'アプリケーションプログラミングインタフェース'],
    say: 'プログラムどうしが、HTTPでデータをやりとりする窓口。',
    rel: ['API', 'の上で動く', 'HTTP'],
    links: [
      { type: 'move', to: 'http', verb: 'の上で動く' },
      { type: 'move', to: 'message', verb: 'メソッドで頼む' },
      { type: 'term', label: 'JSON', verb: 'データの書き方', say: 'データを {"name": "値"} の形で書く決まり。APIの答えによく使う。', ex: '{"user": "sato", "age": 30}', used: [{ label: 'メッセージの本文', to: 'message' }] },
    ],
    compare: cmp(['', 'REST', 'GraphQL'], d('頼み方', 'URLとメソッドで、ものを指す', '1つの窓口に、欲しい項目を書いて送る'), d('返ってくる量', '決まった形で全部', '頼んだ項目だけ'), r('窓口の数', 'もの（資源）ごとに複数', '1つ')),
  },
];

export const ELEMENTS: Record<string, Element> = Object.fromEntries(list.map((e) => [e.id, e]));

/** 第4段の2つめのタブの名前。決定は「関係・動き」。動きのない要素は形の名前を出す */
export const secondTab = (e: Element) => (e.motion ? '動き' : e.structure ? '構造' : '比較');

export const labelOf = (id: string) => ELEMENTS[id]?.label ?? OUTSIDE[id]?.label ?? id;

/* ---------- 第2段のマップ（350×560 の座標） ---------- */
export type MapNode = { x: number; y: number; w: number; h: number; out?: boolean; pill?: boolean; key?: boolean; lines?: string[]; fs?: number; cap?: string };
export type MapEdge = { id: string; from: string; to: string; p: [[number, number], [number, number]]; lab: string; lx: number; ly: number; a: 'start' | 'end'; side?: boolean; cap?: string };
export type MapRange = { id: string; x: number; y: number; w: number; h: number; label: string; members: string[] };

export const APP_MAP = {
  nodes: {
    browser: { x: 110, y: 46, w: 84, h: 30, out: true, pill: true },
    mailer: { x: 270, y: 46, w: 104, h: 30, out: true, pill: true },
    http: { x: 110, y: 128, w: 78, h: 40 },
    mail: { x: 270, y: 128, w: 76, h: 40 },
    domain: { x: 185, y: 222, w: 124, h: 46, key: true },
    message: { x: 185, y: 322, w: 108, h: 40 },
    cookie: { x: 59, y: 228, w: 96, h: 46, lines: ['Cookie・', 'セッション'], fs: 13 },
    api: { x: 59, y: 266, w: 50, h: 24, pill: true, fs: 12 },
    proxy: { x: 62, y: 430, w: 84, h: 32 },
    lb: { x: 62, y: 463, w: 108, h: 24, pill: true, fs: 12 },
    dns: { x: 301, y: 306, w: 64, h: 32 },
    ntp: { x: 301, y: 344, w: 52, h: 24, pill: true, fs: 12 },
    dhcp: { x: 301, y: 382, w: 64, h: 32 },
    ip: { x: 301, y: 452, w: 88, h: 40, out: true, cap: 'インターネット層' },
    tcpudp: { x: 185, y: 532, w: 104, h: 32, out: true, pill: true },
  } as Record<string, MapNode>,
  ranges: [
    { id: 'web', x: 4, y: 186, w: 110, h: 94, label: 'Webの仕組み', members: ['cookie', 'api'] },
    { id: 'relay', x: 4, y: 396, w: 116, h: 82, label: '中継', members: ['proxy', 'lb'] },
    { id: 'support', x: 256, y: 270, w: 90, h: 134, label: '通信を支える', members: ['dns', 'ntp', 'dhcp'] },
  ] as MapRange[],
  edges: [
    { id: 'e1', from: 'browser', to: 'http', p: [[110, 62], [110, 106]], lab: '使う', lx: 118, ly: 86, a: 'start' },
    { id: 'e2', from: 'mailer', to: 'mail', p: [[270, 62], [270, 106]], lab: '使う', lx: 278, ly: 86, a: 'start' },
    { id: 'e3', from: 'http', to: 'domain', p: [[124, 149], [160, 197]], lab: 'URLで指定', lx: 148, ly: 166, a: 'start' },
    { id: 'e4', from: 'mail', to: 'domain', p: [[256, 149], [216, 197]], lab: '@の後ろ', lx: 252, ly: 178, a: 'start' },
    { id: 'e5', from: 'domain', to: 'message', p: [[185, 246], [185, 300]], lab: '宛先として入る', lx: 177, ly: 290, a: 'end' },
    { id: 'e6', from: 'message', to: 'tcpudp', p: [[185, 343], [185, 514]], lab: '包まれる', lx: 195, ly: 416, a: 'start', cap: '443・25・53…' },
    { id: 'e7', from: 'web', to: 'http', p: [[76, 186], [98, 150]], lab: '状態を覚える', lx: 76, ly: 164, a: 'end', side: true },
    { id: 'e8', from: 'relay', to: 'message', p: [[110, 396], [142, 344]], lab: '受け渡す', lx: 118, ly: 378, a: 'end', side: true },
    { id: 'e9', from: 'dns', to: 'domain', p: [[270, 293], [242, 248]], lab: 'IPに変換', lx: 262, ly: 256, a: 'start', side: true },
    { id: 'e10', from: 'dhcp', to: 'ip', p: [[301, 399], [301, 430]], lab: '配る', lx: 293, ly: 418, a: 'end', side: true },
  ] as MapEdge[],
  // 光る荷物の道。第1段から来て下の層へ渡る。ブラウザとメールソフトで交互に通る
  roads: [
    { pts: [[110, 24], [110, 128], [185, 222], [185, 322], [185, 540]], via: ['browser', 'http', 'domain', 'message', 'tcpudp'] },
    { pts: [[270, 24], [270, 128], [185, 222], [185, 322], [185, 540]], via: ['mailer', 'mail', 'domain', 'message', 'tcpudp'] },
  ] as { pts: [number, number][]; via: string[] }[],
};
