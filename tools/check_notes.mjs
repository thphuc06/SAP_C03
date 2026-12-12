// Run from C:\SAP-C03 with node site/tools/check_notes.mjs
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {parse,serialize,toHTML}=createRequire(import.meta.url)('../assets/js/note-editor.js');
const palette='gray brown orange yellow green blue purple pink red'.split(' ');
const all=[
  '# Title','## Second','### Third','Plain **bold** *italic* ++underline++ ~~strike~~ `code` ==highlight==',
  '[AWS](https://aws.amazon.com/) [lesson](#m0101)','- bullet','  1. nested','    - [x] done','      - [ ] next',
  '▾ Open','  ▸ Closed','    hidden','> quote','> [!💡 yellow] idea','---','```json','{"text":"<ok>"}','```',
  ...palette.map(c=>`[a]{${c}} [b]{bg=${c}} [c]{${c} bg=${c}} {color=${c}} {bg=${c}}`)
].join('\n');
const legacy=['plain\r\n\r\nlast  ','**one** ++two++ ==three==','# Header\n* a\n2) b\n• c',
  '| x | y |\n|---|---|\n| a | **b** |','```\nfoo <bar>\n```','  unrecognised {style=x}\n','> [!tip] Old advice'];
for(const md of [all,...legacy]){
  const blocks=parse(md),out=serialize(blocks);
  assert.equal(out,md);assert.deepEqual(parse(out),blocks);
}
// Exercise canonical output independently of retained legacy source.
assert.equal(serialize(parse(all).map(b=>({...b}))),all);
const softBreak='- first {color=red}  \nsecond';
const [item]=parse(softBreak);
assert.equal(item.text,'first\nsecond');
assert.equal(item.color,'red');
assert.equal(serialize([{...item}]),softBreak);
const edited=parse('> [!warning] Legacy\nChange me\n| table |');
edited[1].text='New text';
assert.equal(serialize(edited),'> [!warning] Legacy\nNew text\n| table |');
assert.match(toHTML('[**bold**]{bg=blue}'),/<span class="nb-blue"><b>bold<\/b><\/span>/);
const html=toHTML(all);
for(const token of ['<h3','<h4','<h5','<b>','<i>','<u>','<s>','<code>','<mark>','<details','<summary>','<blockquote','ne-callout','<hr','<pre','checked','href="#m0101"','href="https://aws.amazon.com/"'])assert.ok(html.includes(token),token);
for(const c of palette)assert.ok(html.includes('nc-'+c+' nb-'+c));
assert.match(toHTML(legacy[3]),/<table>/);
for(const name of ['note','tip','important','warning','caution'])assert.equal(parse('> [!'+name+'] hello')[0].type,'callout');
const hostile=toHTML('<script>alert(1)</script> <img onerror="bad"> [x](javascript:bad) [x](https://a"onclick="bad) [x]{unknown} {bg=url(x)}\n```html\n<img onerror>\n```');
assert.doesNotMatch(hostile,/<script|<img|<a\b|style=|nc-unknown|nb-url/i);
assert.match(hostile,/&lt;script&gt;/);assert.match(hostile,/&lt;img onerror/);
assert.match(hostile,/\{bg=url\(x\)\}/);
console.log(`Notes OK: all blocks, ${palette.length} colours, ${legacy.length} legacy fixtures, 5 callout aliases, escaping and unsafe links.`);
