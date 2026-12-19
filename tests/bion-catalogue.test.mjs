import test from "node:test";
import assert from "node:assert/strict";
import { readCatalogue, publicCataloguePage } from "../src/lib/bion-catalogue.mjs";

const session = { apiOrigin: "https://api.bionapp.com", token: "test-bearer" };
const json = (data, status = 200) => Response.json(data, { status });

test("public shopping accepts Laravel pagination, keeps rates verbatim and ignores supplied links", async () => {
  const result = await readCatalogue("shopping", 2, { fetchImpl: async (url, options) => {
    assert.equal(url.href, "https://api.bionapp.com/public/storeList?page=2&perPage=24&is_cashback=1");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, undefined);
    return json({ data: { last_page: 3, data: [{ id: 7, name: "Example merchant", cashback_string: "Up to 4%", checkout_url: "https://untrusted.invalid" }, { id: 7, name: "Duplicate" }, { name: "Missing ID" }] } });
  } });
  assert.deepEqual(result, { state: "ready", entries: [{ id: "7", name: "Example merchant", cashback: "Up to 4%" }], hasNext: true });
});
test("gift brands request uses scoped server bearer, never persistent cache or checkout", async () => {
  const result = await readCatalogue("gift-cards", 1, { session, fetchImpl: async (url, options) => {
    assert.equal(url.href, "https://api.bionapp.com/public/giftcards?page=1&limit=24");
    assert.equal(options.headers.Authorization, "Bearer test-bearer");
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");
    return json({ data: { data: [{ id: 8, name: "Example gift brand", product_code: "private-response-data" }], last_page: 1 } });
  } });
  assert.deepEqual(result.entries, [{ id: "8", name: "Example gift brand", cashback: "" }]);
  assert.equal(result.hasNext, false);
});
test("gift pages don't fetch without a valid session for the fixed origin", async () => {
  const noFetch = () => { assert.fail("should not contact API"); };
  assert.equal((await readCatalogue("gift-cards", 1, { fetchImpl: noFetch })).state, "sign-in");
  assert.equal((await readCatalogue("gift-cards", 1, { session: { ...session, apiOrigin: "https://untrusted.invalid" }, fetchImpl: noFetch })).state, "sign-in");
  assert.equal((await readCatalogue("gift-cards", 1, { session, fetchImpl: async () => json({}, 401) })).state, "sign-in");
});
test("catalogues distinguish empty from unavailable, malformed payloads and non-JSON", async () => {
  assert.equal((await readCatalogue("shopping", 1, { fetchImpl: async () => json({ data: { data: [] } }) })).state, "empty");
  assert.equal((await readCatalogue("shopping", 1, { fetchImpl: async () => json({ data: null }) })).state, "unavailable");
  assert.equal((await readCatalogue("shopping", 1, { fetchImpl: async () => new Response("<html>proxy error</html>") })).state, "unavailable");
  assert.equal((await readCatalogue("shopping", 1, { fetchImpl: async () => json({}, 503) })).state, "unavailable");
});
test("pages clamp invalid, multivalue and out-of-range input", () => {
  assert.equal(publicCataloguePage(["3", "4"]), 1);
  assert.equal(publicCataloguePage("0"), 1);
  assert.equal(publicCataloguePage("2&perPage=999"), 1);
  assert.equal(publicCataloguePage("37"), 20);
  assert.equal(publicCataloguePage("12"), 12);
});
