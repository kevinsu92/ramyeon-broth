import test from "node:test";
import assert from "node:assert/strict";
import { biteMg, NOODLE_BITES, sipMg } from "../broth.ts";

test("건더기를 다 먹고 국물을 다 마시면 한 개의 나트륨이 된다", () => {
  assert.equal(biteMg(1790, 0.6, NOODLE_BITES, NOODLE_BITES) + sipMg(1790, 0.6, 500), 1790);
});
test("정한 수를 넘게 먹어도 늘지 않는다", () => {
  assert.equal(biteMg(1790, 0.6, 99, NOODLE_BITES), biteMg(1790, 0.6, NOODLE_BITES, NOODLE_BITES));
  assert.equal(biteMg(1790, 0.6, 0, NOODLE_BITES), 0);
});
