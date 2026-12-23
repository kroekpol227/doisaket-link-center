const dns = require("dns").promises;
const priv = /^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::|f[cd]|fe80)/i;

module.exports = async (req, res) => {
  try {
    let url = new URL(req.query.url), page;
    for (let i = 0; i < 4; i++) {
      if (!/^https?:$/.test(url.protocol)) throw 0;
      const ips = await dns.lookup(url.hostname, { all: true });
      if (ips.some(a => priv.test(a.address))) throw 0;
      page = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(6000) });
      const next = page.headers.get("location");
      if (!next) break;
      url = new URL(next, url);
    }
    if (!page.ok) throw 0;
    const buf = await page.arrayBuffer();
    const head = new TextDecoder().decode(buf.slice(0, 4000));
    const set = /(tis-620|windows-874)/i.test(page.headers.get("content-type") + head) ? "windows-874" : "utf-8";
    const m = new TextDecoder(set).decode(buf).match(/<title[^>]*>([^<]*)<\/title>/i);
    res.json({ title: m ? m[1].replace(/&amp;/g, "&").trim().slice(0, 80) : "" });
  } catch {
    res.json({ title: "" });
  }
};