// Validate the whole file before making the first write.
async function writeCustomers(db, records) {
  const ids = new Set();
  for (const { id } of records) {
    if (typeof id !== "string" || !id.trim() || id.includes("/") || ids.has(id)) {
      throw new Error("Each customer needs a unique nonempty document ID without slashes.");
    }
    ids.add(id);
  }

  for (let start = 0; start < records.length; start += 500) {
    const batch = db.batch();
    for (const record of records.slice(start, start + 500)) {
      batch.set(db.collection("customers").doc(record.id), record);
    }
    await batch.commit();
  }
}

module.exports = { writeCustomers };
