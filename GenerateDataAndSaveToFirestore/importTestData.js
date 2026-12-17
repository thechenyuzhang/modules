const { readFile } = require("fs").promises;
const { promisify } = require("util");
const parse = promisify(require("csv-parse"));
const { Firestore } = require("@google-cloud/firestore");
const { Logging } = require("@google-cloud/logging");

const logName = "logs-importTestData";

// Creates a Logging client
const logging = new Logging();
const log = logging.log(logName);

const resource = {
  type: "global",
};

if (process.argv.length < 3) {
  console.error("Please include a path to a csv file");
  process.exit(1);
}

const db = new Firestore();

const { writeCustomers } = require("./batches");

async function importCsv(csvFileName) {
  const fileContents = await readFile(csvFileName, "utf8");
  const records = await parse(fileContents, { columns: true });
  await writeCustomers(db, records);
  console.log(`Wrote ${records.length} records`);
  // A text log entry
  const success_message = `Success: importTestData - Wrote ${records.length} records`;
  const entry = log.entry(
    { resource: resource },
    { message: `${success_message}` }
  );
  await log.write([entry]);
}

importCsv(process.argv[2]).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
