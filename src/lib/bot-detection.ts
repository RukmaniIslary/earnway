/**
 * Lightweight bot / crawler detection based on User-Agent string.
 * We do not rely on this alone — it is one signal among several.
 * Unknown or empty UAs are treated as suspicious but not auto-blocked.
 */

const BOT_PATTERNS = [
  /bot/i,
  /crawl/i,
  /spider/i,
  /slurp/i,
  /facebookexternalhit/i,
  /twitterbot/i,
  /linkedinbot/i,
  /whatsapp/i,
  /telegrambot/i,
  /googlebot/i,
  /bingbot/i,
  /yandex/i,
  /duckduckbot/i,
  /baidu/i,
  /semrush/i,
  /ahrefs/i,
  /mj12bot/i,
  /python-requests/i,
  /go-http-client/i,
  /curl\//i,
  /wget\//i,
  /libwww/i,
  /java\//i,
  /httpclient/i,
  /axios\//i,
  /node-fetch/i,
  /okhttp/i,
  /scrapy/i,
  /phantomjs/i,
  /headlesschrome/i,
  /selenium/i,
  /puppeteer/i,
  /playwright/i,
];

export function isBot(userAgent: string | null): boolean {
  if (!userAgent || userAgent.trim().length === 0) return true;
  return BOT_PATTERNS.some((re) => re.test(userAgent));
}
