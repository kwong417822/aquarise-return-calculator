const assert = require("node:assert/strict");
const test = require("node:test");

const { calculateMonthlyCompoundValue } = require("./calculation.js");

function assertClose(actual, expected, tolerance = 0.01) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

test("zero return equals total monthly contributions", () => {
  assert.equal(calculateMonthlyCompoundValue(3000, 0, 5), 180000);
});

test("dividend plan compounds monthly at a 5% effective annual return", () => {
  assertClose(calculateMonthlyCompoundValue(3000, 5, 1), 36967.73258879);
  assertClose(calculateMonthlyCompoundValue(3000, 5, 30), 2456093.54799894);
});

test("savings plan compounds monthly at a 6.5% effective annual return", () => {
  assertClose(calculateMonthlyCompoundValue(3000, 6.5, 30), 3217921.9911253);
});

test("rejects invalid contribution and rate inputs", () => {
  assert.throws(() => calculateMonthlyCompoundValue(-1, 5, 1), RangeError);
  assert.throws(() => calculateMonthlyCompoundValue(3000, -100, 1), RangeError);
});
