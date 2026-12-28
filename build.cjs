// Optional offline distribution, separate from the working tree.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
function data(file) {
  const mime=file.endsWith('.webp')?'image/webp':'audio/mpeg';
  return 'data:'+mime+';base64,'+fs.readFileSync(path.join(__dirname,file)).toString('base64');
}
const output=process.argv[2] || 'Sorei-Tactics.html';
const html=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/assets\/[a-z]+\.(?:webp|mp3)/g,data)
  .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>');
fs.writeFileSync(output,html,{flag:'wx'});
console.log(output, Buffer.byteLength(html),'bytes');
