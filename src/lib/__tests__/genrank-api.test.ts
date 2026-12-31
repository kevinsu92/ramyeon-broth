import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { describeFailure, getQuestionResults, resetApiState, type Deps } from "../genrank-api.ts";

// 실제 키가 아닌 시험용 값. 저장소 검사에서 키로 오인하지 않도록 조립한다.
const KEY = ["grk", "UNITTEST", "ONLY"].join("_");
const json = (body: unknown, init: ResponseInit & { headers?: Record<string, string> } = {}) =>
  new Response(JSON.stringify(body), { status: 200, ...init, headers: { "content-type": "application/json", ...(init.headers ?? {}) } });
const mk = (handler: (url: string, init: RequestInit) => Response | Promise<Response>, env: Deps["env"] = { GENRANK_API_KEY: KEY }): { deps: Deps; calls: { url: string; init: RequestInit }[] } => {
  const calls: { url: string; init: RequestInit }[] = [];
  return { calls, deps: { env, sleep: async () => {}, fetch: (async (u: string | URL | Request, init?: RequestInit) => { calls.push({ url: String(u), init: init ?? {} }); return handler(String(u), init ?? {}); }) as typeof fetch } };
};
beforeEach(() => resetApiState());

test("키가 없으면 호출하지 않고 no_key", async () => {
  const { deps, calls } = mk(() => json({}), {});
  const r = await getQuestionResults("a", deps);
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.reason, "no_key");
  assert.equal(calls.length, 0);
});
test("429 는 한도 안내를 돌려주고 키는 안내에 없다", async () => {
  const { deps } = mk(() => new Response("", { status: 429, headers: { "retry-after": "60" } }));
  const r = await getQuestionResults("a", deps);
  assert.ok(!r.ok && r.reason === "rate_limited");
  if (!r.ok) assert.ok(!JSON.stringify([r, describeFailure(r)]).includes(KEY));
});
test("일 잔여가 기준 아래면 더 부르지 않는다", async () => {
  const { deps, calls } = mk(() => json({}, { headers: { "x-quota-remaining": "3", "x-quota-limit": "1000" } }));
  await getQuestionResults("a", deps);
  const r = await getQuestionResults("b", deps);
  assert.ok(!r.ok && r.reason === "quota_low");
  assert.equal(calls.length, 1);
});

test("이미 읽은 주소는 분당 상한에 세지 않고, 새 주소만 센다", async () => {
  resetApiState();
  const deps: Deps = { env: { GENRANK_API_KEY: "grk_test_key_123456" }, now: () => 1_000_000, fetch: (async () => new Response("{}", { status: 200 })) as typeof fetch };
  for (let i = 0; i < 40; i++) assert.equal((await getQuestionResults("same", deps)).ok, true);
  for (let i = 0; i < 19; i++) assert.equal((await getQuestionResults(`other-${i}`, deps)).ok, true);
  const over = await getQuestionResults("one-more", deps);
  assert.equal(over.ok === false && over.reason, "rate_limited");
  assert.equal((await getQuestionResults("same", deps)).ok, true);
});

test("ETag 가 와도 if-none-match 를 보내지 않는다(보내면 Next 캐시를 지나 실제 호출이 나간다)", async () => {
  const { deps, calls } = mk(() => json({}, { headers: { etag: '"v1"' } }));
  await getQuestionResults("a", deps);
  await getQuestionResults("a", deps);
  assert.equal(calls.length, 2);
  assert.ok(!("if-none-match" in (calls[1].init.headers as Record<string, string>)));
});
