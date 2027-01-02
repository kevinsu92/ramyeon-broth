import test from "node:test";
import assert from "node:assert/strict";
import { BITE_MS, MOUTH, noodleStrands, toolAt, type Bite } from "../eat.ts";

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
test("면 가닥은 젓가락에 매달려 늘어지고 같은 때면 같은 모양이다", () => {
  assert.equal(noodleStrands(0.2, 390, 844, 400).length, 0);
  const a = noodleStrands(0.6, 390, 844, 400), tip = toolAt(0.6, "noodle", 390, 844, 400);
  assert.deepEqual(a, noodleStrands(0.6, 390, 844, 400));
  for (const pts of a) {
    assert.ok(Math.abs(pts[0][1] - tip.y) < 5);
    assert.ok(pts.at(-1)![1] > tip.y + 60);
    assert.ok(pts.every((p) => p.every(Number.isFinite)));
  }
});
