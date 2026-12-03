import test from 'node:test';
import assert from 'node:assert/strict';
import {BASELINE, KO, blob, navKey, comparePair, validate} from './check-bilingual-docs.mjs';

const p='operations/example.md', q='runbooks/older.md';
const source='# Example\n\n## Outcome\n\nObserved 200. \x60HTTP=200\x60.\n\n[Ref](https://example.org/a_(b))\n\n~~~sh\ncurl example.org\n~~~\n';
const korean='# 예시\n\n## 결과 {#outcome}\n\n관측 결과는 200입니다. \x60HTTP=200\x60.\n\n[참고](https://example.org/a_(b))\n\n~~~sh\ncurl example.org\n~~~\n';
const item=text=>({sha:blob(text),text});
const labels={[navKey(p)]:{message:'운영 예시'},[navKey(q)]:{message:'기존 문서'}};
const pair=(en,ko)=>({source:blob(en),korean:blob(ko)});
const fresh=()=>({files:new Map([[p,item(source)],[KO+p,item(korean)]]),manifest:{version:1,baseline:BASELINE,legacy:{},pairs:{[p]:pair(source,korean)}},baseline:new Map(),labels});
const legacy=()=>({files:new Map([[q,item(source)]]),manifest:{version:1,baseline:BASELINE,legacy:{[q]:blob(source)},pairs:{}},baseline:new Map([[q,blob(source)]]),labels});
const has=(f,pattern)=>assert.ok(validate(f).some(e=>pattern.test(e)),validate(f).join('\n'));

test('valid new pair, including tilde fences and nested parentheses in link target',()=>assert.deepEqual(validate(fresh()),[]));
test('new source without translation is rejected',()=>{const f=fresh();f.files.delete(KO+p);delete f.manifest.pairs[p];has(f,/missing Korean translation/);});
test('exact unchanged legacy source is allowed',()=>assert.deepEqual(validate(legacy()),[]));
test('even a small legacy source edit requires a translation',()=>{const f=legacy();f.files.set(q,item(source+'\n'));has(f,/legacy source changed/);});
test('forged legacy hash is rejected',()=>{const f=legacy();f.baseline.delete(q);has(f,/not an original untranslated/);});
test('completed translation retires legacy exemption',()=>{const f=legacy();f.files.set(KO+q,item(korean));delete f.manifest.legacy[q];f.manifest.pairs[q]=pair(source,korean);assert.deepEqual(validate(f),[]);});
test('stale legacy entry fails even when paired',()=>{const f=legacy();f.files.set(KO+q,item(korean));f.manifest.pairs[q]=pair(source,korean);has(f,/remove retired legacy exception/);});
test('reintroduced exception is rejected relative to PR base',()=>{const f=legacy();f.previousManifest={legacy:{},pairs:{}};has(f,/cannot be added or restored/);});
test('previously translated record cannot lose Korean body',()=>{const f=legacy();f.previous=new Map([[q,blob(source)],[KO+q,blob(korean)]]);has(f,/existing Korean translation cannot be removed/);});
test('orphaned Korean body rejected',()=>{const f=fresh();f.files.delete(p);has(f,/orphan Korean translation/);});
test('paired deletion accepted with registry retirement',()=>{const f=fresh();f.previous=new Map([[p,blob(source)],[KO+p,blob(korean)]]);f.files.clear();f.manifest.pairs={};assert.deepEqual(validate(f),[]);});
test('missing Korean title rejected',()=>{const f=fresh();f.labels={};has(f,/missing Korean navigation title/);});
test('update-log uses stable updates sidebar key',()=>assert.equal(navKey('update-log/a.md'),'sidebar.updates.doc.update-log/a'));
test('unreviewed English edit fails fingerprint check',()=>{const f=fresh();f.files.set(p,item(source.replace('Observed 200','Observed HTTP 200')));has(f,/fingerprint stale/);});
test('unreviewed Korean edit fails fingerprint check',()=>{const f=fresh();f.files.set(KO+p,item(korean.replace('관측 결과','확인 결과')));has(f,/fingerprint stale/);});
test('registry update cannot hide English-only edit in PR or push',()=>{const f=fresh();f.previous=new Map([[p,blob(source)],[KO+p,blob(korean)]]);const en=source.replace('Observed 200','Observed HTTP 200');f.files.set(p,item(en));f.manifest.pairs[p]=pair(en,korean);has(f,/without a Korean content change/);});
test('synchronized edit accepted',()=>{const f=fresh();f.previous=new Map([[p,blob(source)],[KO+p,blob(korean)]]);const en=source.replace('Observed 200','Observed HTTP 200'),ko=korean.replace('관측 결과는 200','관측 결과는 HTTP 200');f.files.set(p,item(en));f.files.set(KO+p,item(ko));f.manifest.pairs[p]=pair(en,ko);assert.deepEqual(validate(f),[]);});
test('translation-only correction accepted',()=>{const f=fresh();f.previous=new Map([[p,blob(source)],[KO+p,blob(korean)]]);const ko=korean.replace('관측 결과','확인 결과');f.files.set(KO+p,item(ko));f.manifest.pairs[p]=pair(source,ko);assert.deepEqual(validate(f),[]);});
test('unchanged adoption pair is grandfathered, edits activate structural checks',()=>{const f=fresh();const ko=korean.replace('curl example.org','curl example.net');f.files.set(KO+p,item(ko));f.manifest.pairs[p]=pair(source,ko);f.baseline=new Map([[p,blob(source)],[KO+p,blob(ko)]]);assert.deepEqual(validate(f),[]);f.files.set(KO+p,item(ko+'\n'));f.manifest.pairs[p]=pair(source,ko+'\n');has(f,/fenced command\/log blocks differ/);});
test('changed command, inline identifier, link, anchor or ID rejected',()=>{
  for(const [from,to,pattern] of [['curl example.org','curl example.net',/fenced/],['HTTP=200','HTTP=201',/inline code/],['a_(b)','a_(c)',/link destinations/],['#outcome','#different',/heading anchors/]]){
    assert.ok(comparePair(source,korean.replace(from,to)).some(e=>pattern.test(e)),String(pattern));
  }
  assert.ok(comparePair('---\nid: a\n---\n'+source,'---\nid: b\n---\n'+korean).some(e=>/front matter/.test(e)));
});
test('unclosed fences fail, backtick fences and inline spans preserved',()=>{
  const tick=String.fromCharCode(96).repeat(3);
  assert.ok(comparePair(source,korean.replace('~~~\n','')).some(e=>/Unclosed/.test(e)));
  assert.deepEqual(comparePair(source.replaceAll('~~~',tick),korean.replaceAll('~~~',tick)),[]);
});
test('English fallback or Korean heading without prose is not a translation',()=>{assert.ok(comparePair(source,source).some(e=>/Korean prose/.test(e)));assert.ok(comparePair(source,'# 제목\n\n## 결과 {#outcome}\n\nEnglish only.').some(e=>/Korean prose/.test(e)));});
