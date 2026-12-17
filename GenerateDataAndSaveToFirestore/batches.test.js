const assert = require("node:assert/strict");
const { test } = require("node:test");
const { writeCustomers } = require("./batches");

function mockDatabase() {
  const commits = [];
  return {
    commits,
    collection(name) {
      assert.equal(name, "customers");
      return { doc: id => id };
    },
    batch() {
      const ids = [];
      return {
        set(id, record) {
          assert.equal(id, record.id);
          ids.push(id);
        },
        async commit() { commits.push(ids); },
      };
    },
  };
}

const rows = n => Array.from({ length: n }, (_, i) => ({ id: String(i) }));
for (const [n, batches] of [[0, []], [500, [500]], [501, [500, 1]], [1000, [500, 500]]]) {
  test("batch sizes for " + n + " records", async () => {
    const db = mockDatabase();
    await writeCustomers(db, rows(n));
    assert.deepEqual(db.commits.map(batch => batch.length), batches);
    assert.deepEqual(db.commits.flat(), rows(n).map(row => row.id));
  });
}

test("invalid or repeated IDs prevent all writes", async () => {
  for (const id of [undefined, "", " ", "a/b", "10"]) {
    const db = mockDatabase();
    await assert.rejects(writeCustomers(db, [...rows(500), { id }]), /document ID/);
    assert.equal(db.commits.length, 0);
  }
});
