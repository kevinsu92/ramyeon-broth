import { test } from "node:test";
import assert from "node:assert/strict";
import { BROTH_ML, SPOON_ML, sipMg } from "../broth.ts";

test("한 숟갈: 신라면 국물 10mL 는 약 24mg, 다 마시면 국물 몫 전체", () => {
  assert.equal(sipMg(1790, 0.68, SPOON_ML), 24);
  assert.equal(sipMg(1790, 0.68, BROTH_ML), 1217);
  assert.equal(sipMg(1790, 0.68, BROTH_ML * 2), 1217);
});
