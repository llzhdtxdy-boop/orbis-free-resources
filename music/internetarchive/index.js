// Internet Archive audio connector. License is checked per item before it is shown or played.
export default function createPlugin(host) {
  const API = 'https://archive.org';
  const ALLOWED = [
    'http://creativecommons.org/publicdomain/mark/1.0/','https://creativecommons.org/publicdomain/mark/1.0/',
    'http://creativecommons.org/publicdomain/zero/1.0/','https://creativecommons.org/publicdomain/zero/1.0/',
    'http://creativecommons.org/licenses/by/4.0/','https://creativecommons.org/licenses/by/4.0/',
    'http://creativecommons.org/licenses/by-sa/4.0/','https://creativecommons.org/licenses/by-sa/4.0/',
    'http://creativecommons.org/licenses/by/3.0/','https://creativecommons.org/licenses/by/3.0/',
    'http://creativecommons.org/licenses/by-sa/3.0/','https://creativecommons.org/licenses/by-sa/3.0/'
  ];
  const clean = v => typeof v === 'string' ? v.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
  const esc = v => encodeURIComponent(v);
  function ident(v) {
    if (typeof v !== 'string' || !/^(?!\.{1,2}$)[A-Za-z0-9_.-]{1,120}$/.test(v)) throw host.error('BAD_INPUT', '音频编号无效：' + String(v).slice(0, 80));
    return v;
  }
  function page(v) {
    if (!Number.isSafeInteger(v) || v < 1 || v > 10000) throw host.error('BAD_INPUT', '页码无效');
    return v;
  }
  function licensed(url) { return ALLOWED.includes(String(url || '').trim().toLowerCase()); }
  async function json(url) {
    const r = await host.request({url, method: 'GET'});
    if (r.status === 404) throw host.error('NOT_FOUND', 'Internet Archive 中没有找到该音频');
    if (r.status === 429) throw host.error('RATE_LIMITED', '请求过于频繁，请稍后重试');
    if (r.status < 200 || r.status >= 300) throw host.error('HTTP_ERROR', 'Internet Archive 暂时不可用');
    try { return JSON.parse(r.body); } catch { throw host.error('PARSE_ERROR', 'Internet Archive 返回的数据格式无效'); }
  }
  function queryUrl(query, p) {
    return API + '/advancedsearch.php?q=' + esc(query) +
      '&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=creator&fl%5B%5D=licenseurl&rows=20&page=' + p + '&output=json';
  }
  async function metadata(id) {
    const data = await json(API + '/metadata/' + ident(id));
    const m = data.metadata || {};
    const license = clean(m.licenseurl || m.license_url);
    if (!licensed(license)) throw host.error('ACCESS_DENIED', '该录音没有明确列出本连接器支持的开放许可');
    const files = (Array.isArray(data.files) ? data.files : []).filter(f => {
      const n = String(f.name || '').toLowerCase();
      return !f.private && /\.(mp3|ogg|flac|wav)$/.test(n) && !/(thumb|thumbnail|sample|preview|_meta|_files)/.test(n);
    });
    const priority = f => /\.mp3$/i.test(f.name) ? 0 : /\.ogg$/i.test(f.name) ? 1 : /\.flac$/i.test(f.name) ? 2 : 3;
    files.sort((a,b) => priority(a)-priority(b) || Number(a.size || 0)-Number(b.size || 0));
    if (!files.length) throw host.error('NOT_FOUND', '该条目没有可直接播放的 MP3、OGG、FLAC 或 WAV 文件');
    const title = clean(m.title) || id;
    const creator = clean(m.creator);
    return {id, title, creator, description: clean(m.description).slice(0,5000), license,
      url: API + '/details/' + id, files: files.slice(0,100)};
  }
  function mime(name) {
    const ext = name.split('.').pop().toLowerCase();
    return ({mp3:'audio/mpeg',ogg:'audio/ogg',flac:'audio/flac',wav:'audio/wav'})[ext] || 'audio/mpeg';
  }
  function trackUrl(id, name) { return API + '/download/' + esc(id) + '/' + esc(name); }
  function item(m) {
    return {id:m.id,title:m.title,url:m.url,authors:m.creator?[m.creator]:[],description:m.description,
      sourceName:'Internet Archive'};
  }
  return {
    async latest({page: p}) {
      return this.search({query:'Beethoven',page:p});
    },
    async search({query, page: p}) {
      const term = clean(query).slice(0,100).replace(/[\\"]/g,' ');
      const base = 'mediatype:audio AND (licenseurl:"http://creativecommons.org/publicdomain/mark/1.0/" OR licenseurl:"https://creativecommons.org/publicdomain/mark/1.0/" OR licenseurl:"http://creativecommons.org/publicdomain/zero/1.0/" OR licenseurl:"https://creativecommons.org/publicdomain/zero/1.0/" OR licenseurl:"http://creativecommons.org/licenses/by/4.0/" OR licenseurl:"https://creativecommons.org/licenses/by/4.0/" OR licenseurl:"http://creativecommons.org/licenses/by-sa/4.0/" OR licenseurl:"https://creativecommons.org/licenses/by-sa/4.0/")';
      const q = term ? base + ' AND (title:"' + term + '" OR creator:"' + term + '" OR description:"' + term + '")' : base;
      const data = await json(queryUrl(q,page(p)));
      const docs = data.response?.docs || [];
      const items = [];
      for (const row of docs.slice(0,8)) {
        try { items.push(item(await metadata(String(row.identifier || '')))); }
        catch (e) { if (e?.code !== 'ACCESS_DENIED' && e?.code !== 'NOT_FOUND') throw e; }
      }
      const total = Number(data.response?.numFound || 0);
      return {items,nextPage:p*20<total?p+1:null};
    },
    async detail({itemId}) {
      const m=await metadata(itemId);
      return {...item(m),description:(m.description?m.description+'\n\n':'')+'许可：'+m.license+'\n来源：'+m.url};
    },
    async chapters({itemId,page:p}) {
      const m=await metadata(itemId);
      const size=50,offset=(page(p)-1)*size;
      return {items:m.files.slice(offset,offset+size).map(f=>({id:f.name,title:f.name})),
        nextPage:m.files.length>offset+size?p+1:null};
    },
    async resolve({itemId,chapterId}) {
      const m=await metadata(itemId);
      const f=m.files.find(x=>x.name===chapterId);
      if(!f) throw host.error('NOT_FOUND','音频文件不存在');
      return {kind:'audio',sources:[{id:'ia-'+f.name,label:f.name,url:trackUrl(m.id,f.name),
        mimeType:mime(f.name),expiresAt:null}]};
    }
  };
}
