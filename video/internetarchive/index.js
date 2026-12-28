// Internet Archive video connector. Only items with an explicit allowlisted license URL are surfaced.
export default function createPlugin(host) {
  const API = 'https://archive.org';
  const ALLOWED = [
    'http://creativecommons.org/publicdomain/mark/1.0/',
    'https://creativecommons.org/publicdomain/mark/1.0/',
    'http://creativecommons.org/publicdomain/zero/1.0/',
    'https://creativecommons.org/publicdomain/zero/1.0/',
    'http://creativecommons.org/licenses/by/4.0/',
    'https://creativecommons.org/licenses/by/4.0/',
    'http://creativecommons.org/licenses/by-sa/4.0/',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    'http://creativecommons.org/licenses/by/3.0/',
    'https://creativecommons.org/licenses/by/3.0/',
    'http://creativecommons.org/licenses/by-sa/3.0/',
    'https://creativecommons.org/licenses/by-sa/3.0/'
  ];
  const clean = v => typeof v === 'string' ? v.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : '';
  const esc = v => encodeURIComponent(v);
  function ident(v) {
    if (typeof v !== 'string' || !/^(?!\\.{1,2}$)[A-Za-z0-9_.-]{1,120}$/.test(v)) throw host.error('BAD_INPUT', '影片编号无效：' + String(v).slice(0, 80));
    return v;
  }
  function page(v) {
    if (!Number.isSafeInteger(v) || v < 1 || v > 10000) throw host.error('BAD_INPUT', '页码无效');
    return v;
  }
  function licensed(url) { return ALLOWED.includes(String(url || '').trim().toLowerCase()); }
  async function json(url) {
    const r = await host.request({url, method: 'GET'});
    if (r.status === 404) throw host.error('NOT_FOUND', 'Internet Archive 中没有找到该影片');
    if (r.status === 429) throw host.error('RATE_LIMITED', '请求过于频繁，请稍后重试');
    if (r.status < 200 || r.status >= 300) throw host.error('HTTP_ERROR', 'Internet Archive 暂时不可用');
    try { return JSON.parse(r.body); } catch { throw host.error('PARSE_ERROR', 'Internet Archive 返回的数据格式无效'); }
  }
  function queryUrl(query, p) {
    const params = [
      'q=' + esc(query),
      'fl%5B%5D=identifier',
      'fl%5B%5D=title',
      'fl%5B%5D=creator',
      'fl%5B%5D=licenseurl',
      'rows=20',
      'page=' + p,
      'output=json'
    ];
    return API + '/advancedsearch.php?' + params.join('&');
  }
  async function metadata(id) {
    const data = await json(API + '/metadata/' + ident(id));
    const m = data.metadata || {};
    const license = clean(m.licenseurl || m.license_url);
    if (!licensed(license)) throw host.error('ACCESS_DENIED', '该影片没有明确列出本连接器支持的开放许可');
    const files = Array.isArray(data.files) ? data.files : [];
    const candidates = files.filter(f => {
      const n = String(f.name || '').toLowerCase();
      return !f.private && /\.(mp4|webm)$/.test(n) && !/(thumb|thumbnail|sample|preview)/.test(n);
    }).sort((a,b) => {
      const score = f => /_512kb\.mp4$/.test(f.name) ? 0 : /_256kb\.mp4$/.test(f.name) ? 1 : /\.mp4$/.test(f.name) ? 2 : 3;
      return score(a) - score(b) || Number(a.size || 0) - Number(b.size || 0);
    });
    if (!candidates.length) throw host.error('NOT_FOUND', '该影片没有可直接播放的 MP4 或 WebM 文件');
    const title = clean(m.title) || id;
    const creator = clean(m.creator);
    const description = clean(m.description).slice(0, 5000);
    const file = candidates[0];
    return {
      id, title, creator, description, license, file,
      url: API + '/details/' + id,
      stream: API + '/download/' + esc(id) + '/' + esc(file.name),
      mimeType: /\.webm$/i.test(file.name) ? 'video/webm' : 'video/mp4'
    };
  }
  function toItem(row) {
    const id = ident(String(row.identifier || ''));
    return {id, title: clean(row.title) || id, url: API + '/details/' + id,
      authors: clean(row.creator) ? [clean(row.creator)] : [], sourceName: 'Internet Archive'};
  }
  return {
    async latest({page: p}) { return this.search({query: '', page: p}); },
    async search({query, page: p}) {
      const term = clean(query).slice(0, 100).replace(/[\\"]/g, ' ');
      const base = 'mediatype:movies AND (licenseurl:"http://creativecommons.org/publicdomain/mark/1.0/" OR licenseurl:"https://creativecommons.org/publicdomain/mark/1.0/" OR licenseurl:"http://creativecommons.org/publicdomain/zero/1.0/" OR licenseurl:"https://creativecommons.org/publicdomain/zero/1.0/" OR licenseurl:"http://creativecommons.org/licenses/by/4.0/" OR licenseurl:"https://creativecommons.org/licenses/by/4.0/" OR licenseurl:"http://creativecommons.org/licenses/by-sa/4.0/" OR licenseurl:"https://creativecommons.org/licenses/by-sa/4.0/")';
      const q = term ? base + ' AND (title:"' + term + '" OR creator:"' + term + '" OR description:"' + term + '")' : base;
      const data = await json(queryUrl(q, page(p)));
      const docs = data.response?.docs || [];
      const items = [];
      for (const row of docs.slice(0, 20)) {
        try {
          const meta = await metadata(String(row.identifier || ''));
          items.push({...toItem(row), title: meta.title, authors: meta.creator ? [meta.creator] : []});
        } catch (e) {
          if (e?.code !== 'ACCESS_DENIED' && e?.code !== 'NOT_FOUND') throw e;
        }
      }
      const total = Number(data.response?.numFound || 0);
      return {items, nextPage: p * 20 < total ? p + 1 : null};
    },
    async detail({itemId}) {
      const m = await metadata(itemId);
      return {id: m.id, title: m.title, url: m.url, authors: m.creator ? [m.creator] : [],
        description: (m.description ? m.description + '\n\n' : '') + '许可：' + m.license + '\n来源：' + m.url};
    },
    async chapters({itemId, page: p}) {
      const m = await metadata(itemId);
      if (p !== 1) return {items: [], nextPage: null};
      return {items: [{id: m.file.name, title: m.title + '（' + m.file.name + '）'}], nextPage: null};
    },
    async resolve({itemId, chapterId}) {
      const m = await metadata(itemId);
      if (chapterId !== m.file.name) throw host.error('NOT_FOUND', '播放文件不存在');
      return {kind: 'video', sources: [{id: 'archive-direct', label: 'Internet Archive 直连', url: m.stream,
        mimeType: m.mimeType, expiresAt: null}], subtitles: []};
    }
  };
}
