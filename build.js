const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
let html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + read('style.css') + '</style>')
  .replace('<body>', '<body>\n<p id="startup" role="alert">起動しない場合は、このファイルを端末に保存し、プレビューを閉じて Chrome などのブラウザで開いてください。</p>');
for (const file of ['math.js', 'paper-art.js', 'app.js']) {
  const code = read(file) + (file === 'app.js' ? "\ndocument.getElementById('startup').remove();\n" : '');
  html = html.replace(`<script src="${file}"></script>`, () => '<script>\n' + code + '</script>');
}
if (/<script\b[^>]*\bsrc=|<link\b/i.test(html)) throw Error('外部ファイルへの参照が残っています');
fs.writeFileSync(path.join(__dirname, 'sansu.html'), html);
