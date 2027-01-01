const fs = require('node:fs');
const {createHash} = require('node:crypto');
process.chdir(__dirname);
const read = file => fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
const write = (file, data) => fs.writeFileSync('docs/' + file, data);
const head = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; manifest-src 'self'; worker-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#bcebf9">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./icons/192.png">
<script defer src="./register.js"></script>`;
write('index.html',read('index.html')
  .replace('<title>',head+'\n<title>')
  .replace('style="position:absolute"','class="symbols"')
  .replace('</section>','<div id="offline" role="status"></div><button id="reload" hidden>アプリを再読み込み</button></section>'));
write('style.css',read('style.css')+'\n.symbols{position:absolute}\n#offline{font-size:15px;margin-top:20px;color:#214d41}\n#reload{margin-top:14px;padding:14px;background:#087967;color:white;--shadow:#095849}\n');
for (const name of ['app.js','math.js','paper-art.js']) write(name,read(name));
write('.nojekyll','');
const files = ['index.html','style.css','app.js','math.js','paper-art.js','register.js','manifest.webmanifest','icons/192.png','icons/512.png'];
const template = read('sw.template.js');
const hash = createHash('sha256').update(template);
for (const file of files) hash.update(file).update(fs.readFileSync('docs/'+file));
write('sw.js',template.replace('__VERSION__',hash.digest('hex').slice(0,16))
  .replace('__ASSETS__',JSON.stringify(['./',...files])));
