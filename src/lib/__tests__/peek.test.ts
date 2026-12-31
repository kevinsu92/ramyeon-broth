import test from "node:test";
import assert from "node:assert/strict";
import { PEEK_MS, peek, peekLean } from "../draw.ts";

test("첫 화면 미리 보기: 여섯까지 모두 나갔다가 제자리로 돌아오고 3초 안에 끝난다", () => {
  assert.ok(500 + PEEK_MS < 3000);
  for (let i = 0; i < 6; i++) {
    assert.equal(peek(0, i), 0);
    assert.equal(peek(PEEK_MS - 750, i), 1, "모두 나간 때가 있다");
    assert.equal(peek(PEEK_MS, i), 0);
  }
  assert.equal(peekLean(0), 0);
  assert.equal(peekLean(PEEK_MS), 0);
});
