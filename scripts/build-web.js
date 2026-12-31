// 公開するWebページ（GitHub Pages）を dist/ に作る。
// site/ のページをそのまま写し、問題（src/lib/quiz の WEB_BANK）を dist/questions.js に書き出す。
// 使い方：node scripts/build-web.js（できた dist/index.html はブラウザで直接開ける）
const fs = require('fs');
const path = require('path');
const Module = require('module');
const babel = require('@babel/core');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');

// 問題の仕組み（TypeScript）をそのまま読めるようにする
const resolve0 = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  try {
    return resolve0.call(this, req, parent, ...rest);
  } catch (e) {
    if (req.startsWith('.') && parent) {
      for (const ext of ['.ts', '.tsx']) {
        const f = path.resolve(path.dirname(parent.filename), req + ext);
        if (fs.existsSync(f)) return f;
      }
    }
    throw e;
  }
};
for (const ext of ['.ts', '.tsx']) {
  require.extensions[ext] = (m, filename) => {
    const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
      filename,
      babelrc: false,
      configFile: false,
      presets: [[require.resolve('@babel/preset-typescript'), { allExtensions: true, isTSX: ext === '.tsx' }]],
      plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
    });
    m._compile(code, filename);
  };
}

const { WEB_BANK, WEB_ANSWERS } = require(path.join(ROOT, 'src/lib/quiz/bank.ts'));

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'site'), OUT, { recursive: true });
for (const f of ['favicon.png', 'icon.png']) fs.copyFileSync(path.join(ROOT, 'assets', f), path.join(OUT, f));

const quiz = {
  questions: WEB_BANK.map((q) => ({ id: q.id, a: q.answer.join(''), t: q.text, f: q.field })),
  answers: WEB_ANSWERS,
};
fs.writeFileSync(path.join(OUT, 'questions.js'), `// scripts/build-web.js が作ったファイル。手で書き換えない\nwindow.QUIZ = ${JSON.stringify(quiz)};\n`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`dist/ : ${quiz.questions.length} questions, ${quiz.answers.length} answers`);
