import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, lstatSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

export const BASELINE = '64f232b8abccfc1cc17b8c8ee8ef8aa3bafe825b';
export const KO = 'site/i18n/ko/docusaurus-plugin-content-docs/current/';
export const MANIFEST = 'site/bilingual-docs.json';
const NAV = 'site/i18n/ko/docusaurus-plugin-content-docs/current.json';
const record = p => /^(incidents|runbooks|operations|update-log)\/.+\.mdx?$/.test(p);
const own = (obj, key) => Object.hasOwn(obj, key);
const sorted = xs => [...xs].sort();
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const root = fileURLToPath(new URL('../../', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:32*1024*1024});
export const blob = data => {
  const bytes = Buffer.isBuffer(data) ? data : Buffer.from(data);
  return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
};
export function navKey(p) {
  const category=p.split('/')[0];
  return 'sidebar.'+(category==='update-log'?'updates':category)+'.doc.'+p.replace(/\.mdx?$/,'');
}

function fenced(text) {
  const blocks=[], prose=[];
  let open=null, lines=[];
  for(const line of text.replace(/\r\n/g,'\n').split('\n')) {
    if(open) {
      lines.push(line);
      const end=line.match(/^[ \t]*(\x60{3,}|~{3,})[ \t]*$/);
      if(end && end[1][0]===open[0] && end[1].length>=open.length) {
        blocks.push(lines.join('\n')); open=null; lines=[];
      }
    } else {
      const start=line.match(/^[ \t]*(\x60{3,}|~{3,})[^\n]*$/);
      if(start){open=start[1];lines=[line];}
      else prose.push(line);
    }
  }
  if(open) throw new Error('Unclosed fenced code block');
  return {blocks,prose:prose.join('\n')};
}
function frontMatter(s) {
  const m=s.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  return {body:m?s.slice(m[0].length):s, identifiers: (m?.[1]||'').split('\n').filter(l=>/^(id|slug)\s*:/.test(l)).map(l=>l.trim()).sort()};
}
function structure(s) {
  const {body,identifiers}=frontMatter(s.replace(/\r\n/g,'\n'));
  const {blocks,prose}=fenced(body);
  const spans=[...prose.matchAll(/(\x60+)([^\n]*?)\1(?!\x60)/g)].map(m=>m[2]);
  const plain=prose.replace(/(\x60+)([^\n]*?)\1(?!\x60)/g,'');
  const links=[
    ...[...plain.matchAll(/\]\((<[^>\n]+>|(?:\\.|[^()\s]|\([^()\n]*\))+)(?:[ \t]+(?:"[^"]*"|'[^']*'))?\)/g)].map(m=>m[1]),
    ...[...plain.matchAll(/^ {0,3}\[[^\]\n]+\]:[ \t]*(<[^>\n]+>|\S+)/gm)].map(m=>m[1])
  ];
  const anchors=[], used=new Set();
  let first=true;
  for(const line of prose.split('\n')) {
    const m=line.match(/^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*$/);
    if(!m)continue;
    if(first && m[1]==='#'){first=false;continue;}
    first=false;
    const title=m[2].replace(/[ \t]+#+$/,'');
    const explicit=title.match(/\{#([^}]+)\}$/);
    // Standard ATX headings and Docusaurus explicit IDs. Unusual Markdown
    // syntax must be checked by the site build and human review.
    const base=explicit?explicit[1]:title.toLowerCase().replace(/[^\p{L}\p{N}\p{M}_ -]/gu,'').replace(/ /g,'-');
    let id=base,n=0;
    if(explicit&&used.has(id))throw new Error('Duplicate explicit heading ID: '+id);
    while(used.has(id))id=base+'-'+(++n);
    used.add(id);anchors.push(id);
  }
  const bodyProse=plain.replace(/^ {0,3}#{1,6}[ \t]+.*$/gm,'').replace(/\]\([^)\n]*\)/g,']').replace(/^ {0,3}\[[^\]\n]+\]:.*$/gm,'');
  return {blocks,spans:sorted(spans),links:sorted(links),anchors,identifiers,bodyProse};
}
export function comparePair(source,korean) {
  const errors=[];
  try {
    const en=structure(source),ko=structure(korean);
    if(source===korean||!/[가-힣]{2,}/.test(ko.bodyProse))errors.push('Korean prose missing or identical to source');
    for(const [key,label] of [['blocks','fenced command/log blocks'],['spans','inline code'],['links','link destinations'],['anchors','heading anchors'],['identifiers','front matter IDs/slugs']]){
      if(!same(en[key],ko[key]))errors.push(label+' differ');
    }
  } catch(error){errors.push(error.message);}
  return errors;
}

export function validate({files,manifest,baseline,labels,previous=null,previousManifest=null}) {
  const errors=[];
  if(manifest?.version!==1||manifest.baseline!==BASELINE||!manifest.legacy||!manifest.pairs||Array.isArray(manifest.legacy)||Array.isArray(manifest.pairs)||typeof manifest.legacy!=='object'||typeof manifest.pairs!=='object')return ['Invalid bilingual manifest'];
  const legacy=manifest.legacy,pairs=manifest.pairs;
  const sources=sorted([...files.keys()].filter(record));
  const koPaths=sorted([...files.keys()].filter(p=>p.startsWith(KO)&&record(p.slice(KO.length))));
  const fail=(p,message)=>errors.push(p+': '+message);
  for(const [p,sha] of Object.entries(legacy)){
    if(!record(p)||baseline.get(p)!==sha||baseline.has(KO+p))fail(p,'not an original untranslated baseline exception');
    if(previousManifest&&!own(previousManifest.legacy,p))fail(p,'legacy exception cannot be added or restored');
    if(!files.has(p)||files.has(KO+p)||own(pairs,p))fail(p,'remove retired legacy exception');
    else if(files.get(p).sha!==sha)fail(p,'legacy source changed: add Korean translation and retire exception');
  }
  for(const [p,pair] of Object.entries(pairs)){
    if(!record(p)||!files.has(p)||!files.has(KO+p)||own(legacy,p)||!pair||typeof pair!=='object')fail(p,'invalid/stale paired-record entry');
  }
  for(const p of koPaths){
    if(!files.has(p.slice(KO.length)))fail(p,'orphan Korean translation');
  }
  for(const p of sources){
    const en=files.get(p),ko=files.get(KO+p);
    if(!ko){
      if(!own(legacy,p))fail(p,'missing Korean translation');
      if(previous?.has(KO+p))fail(p,'existing Korean translation cannot be removed while source remains');
    }else{
      const entry=pairs[p];
      if(!entry||entry.source!==en.sha||entry.korean!==ko.sha)fail(p,'reviewed pair fingerprint stale: review both texts then record this pair');
      if(previous?.has(p)&&previous.get(p)!==en.sha&&previous.get(KO+p)===ko.sha)fail(p,'English source changed without a Korean content change in this change set');
      // Existing pairs are accepted as-is at adoption only. Any edit to
      // either side activates the structural checks for that pair.
      if(baseline.get(p)!==en.sha||baseline.get(KO+p)!==ko.sha){
        for(const message of comparePair(en.text,ko.text))fail(p,message);
      }
    }
    const title=labels[navKey(p)]?.message;
    if(typeof title!=='string'||!/[가-힣]/.test(title))fail(p,'missing Korean navigation title: '+navKey(p));
  }
  return errors;
}

function tree(ref){
  const result=new Map();
  for(const row of git('ls-tree','-r','-z',ref).split('\0').filter(Boolean)){
    const m=row.match(/^\d+ blob ([0-9a-f]+)\t([\s\S]+)$/);
    if(m)result.set(m[2],m[1]);
  }
  return result;
}
function workingFiles(){
  const result=new Map();
  for(const p of new Set(git('ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean))){
    if(!record(p)&&!(p.startsWith(KO)&&record(p.slice(KO.length))))continue;
    const full=path.join(root,p);
    let stat;
    try{stat=lstatSync(full);}catch(e){if(e.code==='ENOENT')continue;throw e;}
    if(!stat.isFile())throw new Error('Record is not a regular file: '+p);
    const data=readFileSync(full);result.set(p,{sha:blob(data),text:data.toString('utf8')});
  }
  return result;
}
function readJSON(p){return JSON.parse(readFileSync(path.join(root,p),'utf8'));}
function main(args){
  const manifest=readJSON(MANIFEST),files=workingFiles(),baseline=tree(BASELINE),labels=readJSON(NAV);
  if(args[0]==='--record'){
    if(args.length<2)throw new Error('Specify exact reviewed record paths after --record');
    for(const p of args.slice(1)){
      if(!record(p)||p.includes('..'))throw new Error('Expected a public record path: '+p);
      const en=files.get(p),ko=files.get(KO+p);
      if(!en&&!ko&&(own(manifest.pairs,p)||own(manifest.legacy,p))){
        delete manifest.pairs[p];delete manifest.legacy[p];continue;
      }
      if(!en||!ko)throw new Error('Both documents must exist: '+p);
      if(baseline.get(p)!==en.sha||baseline.get(KO+p)!==ko.sha){
        const errors=comparePair(en.text,ko.text);
        if(errors.length)throw new Error(p+': '+errors.join('; '));
      }
      manifest.pairs[p]={source:en.sha,korean:ko.sha};
      delete manifest.legacy[p];
    }
    manifest.pairs=Object.fromEntries(Object.entries(manifest.pairs).sort(([a],[b])=>a<b?-1:a>b?1:0));
    manifest.legacy=Object.fromEntries(Object.entries(manifest.legacy).sort(([a],[b])=>a<b?-1:a>b?1:0));
    writeFileSync(path.join(root,MANIFEST),JSON.stringify(manifest,null,2)+'\n');
    console.log('Recorded explicitly selected reviewed pair(s); commit the manifest with the documents.');
    return;
  }
  if(args.length && (args[0]!=='--base'||args.length!==2||! /^[0-9a-f]{40}$/.test(args[1])))throw new Error('Usage: check-bilingual-docs.mjs [--base COMMIT_SHA | --record PATH ...]');
  let previous=null,previousManifest=null;
  if(args.length){
    previous=tree(args[1]);
    if(previous.has(MANIFEST))previousManifest=JSON.parse(git('show',args[1]+':'+MANIFEST));
  }
  const errors=validate({files,manifest,baseline,labels,previous,previousManifest});
  if(errors.length)throw new Error('Bilingual documentation check failed:\n'+errors.map(e=>'- '+e).join('\n'));
  console.log('BILINGUAL_DOCS_OK paired='+Object.keys(manifest.pairs).length+' legacy='+Object.keys(manifest.legacy).length);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}
}
