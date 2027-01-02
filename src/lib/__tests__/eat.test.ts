import test from "node:test";
import assert from "node:assert/strict";
import { BITE_MS, MOUTH, toolAt, type Bite } from "../eat.ts";

const kinds = Object.keys(BITE_MS) as Bite[];

test("수저는 국물에 들어갔다가 올라온 뒤 입 쪽으로 다가온다", () => {
  for (const kind of kinds) {
    const surf = 400, at = (t: number) => toolAt(t, kind, 390, 844, surf);
    assert.ok(at(0.25).y > surf, `${kind} 담그기`);
    assert.ok(at(0.57).y < surf - 60, `${kind} 들어올리기`);
    assert.ok(at(0.95).y > surf && at(0.95).scale > 1.5, `${kind} 입`);
  }
});
test("장면은 보이지 않게 시작해 보이지 않게 끝난다", () => {
  for (const kind of kinds) {
    assert.equal(toolAt(0, kind, 390, 844, 400).alpha, 0);
    assert.equal(toolAt(1, kind, 390, 844, 400).alpha, 0);
    assert.ok(MOUTH[kind] > 0.6 && MOUTH[kind] < 0.9);
  }
});
