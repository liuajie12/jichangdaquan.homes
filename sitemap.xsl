<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="2.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="zh-CN">
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>XML Sitemap｜机场大全 (jichangdaquan.homes)</title>
        <style>
          body { margin: 0; font-family: "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif; background: #080d18; color: #e8eff8; line-height: 1.6; }
          .wrap { max-width: 1080px; margin: 0 auto; padding: 32px 20px 56px; }
          .header { background: #0e1628; border: 1px solid #2b456d; border-top: 3px solid #d4a64a; padding: 24px 28px; margin-bottom: 24px; }
          h1 { margin: 0 0 8px; font-size: 22px; color: #d4a64a; letter-spacing: 0.08em; }
          .desc { margin: 0; font-size: 13.5px; color: #9fb2ce; }
          .meta { margin-top: 12px; display: flex; gap: 16px; flex-wrap: wrap; font-size: 12px; font-family: Consolas, monospace; color: #38bdf8; }
          .meta a { color: #38bdf8; text-decoration: none; }
          table { width: 100%; border-collapse: collapse; background: #0e1628; border: 1px solid #1c2d48; font-size: 13px; }
          th { text-align: left; padding: 12px 14px; background: #0a1120; color: #d4a64a; border-bottom: 1px solid #2b456d; }
          td { padding: 11px 14px; border-bottom: 1px solid rgba(28,45,72,0.75); color: #9fb2ce; }
          tr:hover td { background: rgba(25,45,78,0.4); }
          td a { color: #38bdf8; text-decoration: none; word-break: break-all; }
          td a:hover { color: #7dd3fc; text-decoration: underline; }
          .prio { font-family: Consolas, monospace; font-weight: 700; color: #ecc56d; }
          .strip { position: fixed; left: 0; right: 0; bottom: 0; height: 6px; display: grid; grid-template-columns: 24% 26% 25% 25%; }
          .strip span:nth-child(1){background:#1e3a63} .strip span:nth-child(2){background:#0d1424} .strip span:nth-child(3){background:#c9384a} .strip span:nth-child(4){background:#d4a64a}
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="header">
            <h1>机场大全 ・ XML 网站地图 (Sitemap)</h1>
            <p class="desc">供 Google、Bing、百度及 AI 搜索引擎（ChatGPT / Perplexity / Claude）抓取索引的标准 Sitemap，覆盖 9 大核心栏目、16 家独立评测与 GEO 文档。</p>
            <div class="meta">
              <span>URL 总数：<xsl:value-of select="count(sitemap:urlset/sitemap:url)"/> 条</span>
              <a href="https://jichangdaquan.homes/">← 返回首页</a>
              <a href="robots.txt">查看 robots.txt</a>
              <a href="llms.txt">查看 llms.txt (GEO)</a>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width:52%;">页面地址 (URL)</th>
                <th>权重 (Priority)</th>
                <th>更新频率</th>
                <th>最后更新</th>
              </tr>
            </thead>
            <tbody>
              <xsl:for-each select="sitemap:urlset/sitemap:url">
                <tr>
                  <td><a href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a></td>
                  <td class="prio"><xsl:value-of select="sitemap:priority"/></td>
                  <td><xsl:value-of select="sitemap:changefreq"/></td>
                  <td style="font-family:Consolas,monospace;"><xsl:value-of select="sitemap:lastmod"/></td>
                </tr>
              </xsl:for-each>
            </tbody>
          </table>
        </div>
        <div class="strip"><span></span><span></span><span></span><span></span></div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
