// Chinese Wikisource connector: public texts from the Wikimedia MediaWiki API.
/** @param {import('../../../sdk/fanfan.d.ts').Host} host */
export default function createPlugin(host) {
  const API = 'https://zh.wikisource.org/w/api.php';
  const clean = value => typeof value === 'string' ? value.trim() : '';
  function pageNumber(value) {
    const n = value ?? 1;
    if (!Number.isSafeInteger(n) || n < 1 || n > 10000) {
      throw host.error('BAD_INPUT', '页码无效');
    }
    return n;
  }
  function pageId(value) {
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1) throw host.error('BAD_INPUT', '作品编号无效');
    return n;
  }
  function url(params) {
    return API + '?' + Object.entries({...params, format: 'json', formatversion: 2, origin: '*'})
      .map(([key, value]) => encodeURIComponent(key) + '=' + encodeURIComponent(String(value)))
      .join('&');
  }
  async function request(params) {
    const response = await host.request({url: url(params), method: 'GET'});
    if (response.status === 429) throw host.error('RATE_LIMITED', '维基文库请求过于频繁，请稍后重试');
    if (response.status === 403) throw host.error('ACCESS_DENIED', '维基文库暂时拒绝访问');
    if (response.status === 404) throw host.error('NOT_FOUND', '没有找到这项内容');
    if (response.status < 200 || response.status >= 300) {
      throw host.error('HTTP_ERROR', '维基文库暂时不可用（HTTP ' + response.status + '）');
    }
    let data;
    try { data = JSON.parse(response.body); }
    catch { throw host.error('PARSE_ERROR', '维基文库没有返回有效 JSON'); }
    if (data.error) throw host.error('UPSTREAM_ERROR', clean(data.error.info) || '维基文库接口返回错误');
    return data;
  }
  function resultItem(row) {
    const id = String(row.pageid);
    return {
      id,
      title: clean(row.title),
      url: 'https://zh.wikisource.org/wiki/' + encodeURIComponent(clean(row.title).replace(/ /g, '_')),
      ...(row.thumbnail?.source ? {cover: {url: row.thumbnail.source}} : {}),
      ...(row.extract ? {description: clean(row.extract).slice(0, 12000)} : {}),
    };
  }
  async function pageData(id) {
    const data = await request({
      action: 'query', pageids: pageId(id), prop: 'extracts|info|pageimages',
      exintro: 1, explaintext: 1, inprop: 'url', piprop: 'thumbnail',
      pithumbsize: 480,
    });
    const page = data.query?.pages?.[0];
    if (!page || page.missing) throw host.error('NOT_FOUND', '维基文库中没有找到这部作品');
    return page;
  }
  return {
    async search({query, page}) {
      const q = clean(query);
      if (!q) throw host.error('BAD_INPUT', '请输入书名、作者或关键词');
      const data = await request({
        action: 'query', list: 'search', srsearch: q.slice(0, 160),
        srnamespace: 0, srlimit: 25, sroffset: (pageNumber(page) - 1) * 25,
        srprop: 'snippet',
      });
      const rows = data.query?.search ?? [];
      const items = rows.filter(row => Number.isSafeInteger(row.pageid) && clean(row.title))
        .map(resultItem);
      const total = Number(data.query?.searchinfo?.totalhits ?? 0);
      const nextPage = (pageNumber(page) * 25 < total) ? pageNumber(page) + 1 : null;
      return {items, nextPage};
    },
    async detail({itemId}) {
      const page = await pageData(itemId);
      const item = resultItem(page);
      return {
        ...item,
        description: clean(page.extract) || '维基文库公开文本。',
        authors: [],
      };
    },
    async chapters({itemId, page}) {
      const id = pageId(itemId);
      const data = await request({action: 'parse', pageid: id, prop: 'sections'});
      const sections = data.parse?.sections ?? [];
      const items = sections.map(section => ({
        id: String(section.index),
        title: clean(section.line) || ('第 ' + section.index + ' 节'),
      }));
      if (!items.length) items.push({id: '0', title: '全文'});
      const p = pageNumber(page), size = 100, offset = (p - 1) * size;
      return {
        items: items.slice(offset, offset + size),
        nextPage: items.length > offset + size ? p + 1 : null,
      };
    },
    async read({itemId, chapterId}) {
      const id = pageId(itemId);
      const section = String(chapterId ?? '0');
      if (!/^\d+$/.test(section)) throw host.error('BAD_INPUT', '章节编号无效');
      const data = await request({action: 'parse', pageid: id, section, prop: 'text'});
      const html = typeof data.parse?.text === 'string' ? data.parse.text : '';
      if (!html) throw host.error('NOT_FOUND', '这一章节暂无可读取正文');
      // MediaWiki parse.text is an HTML fragment, not a full document with <body>.
      // Prefer its content wrapper; fall back to the first parsed element for older skins.
      let blocks = await host.html.blocks(html, '.mw-parser-output', {
        baseUrl: 'https://zh.wikisource.org',
        removeSelectors: ['.mw-editsection', '.reference', '.reflist', '.navbox', 'style', 'script'],
      });
      if (!blocks.length) {
        blocks = await host.html.blocks(html, '*', {
          baseUrl: 'https://zh.wikisource.org',
          removeSelectors: ['.mw-editsection', '.reference', '.reflist', '.navbox', 'style', 'script'],
        });
      }
      const contentBlocks = blocks
        .filter(block => block.type === 'paragraph' && clean(block.text))
        .slice(0, 2000)
        .map(block => ({type: 'paragraph', text: clean(block.text)}));
      if (!contentBlocks.length) throw host.error('PARSE_ERROR', '正文解析为空，暂时无法阅读');
      return {kind: 'novel', blocks: contentBlocks};
    },
  };
}
