const fs = require("fs");
const { randomUUID } = require("node:crypto");
const faker = require("faker");
const { Logging } = require("@google-cloud/logging");

const logName = "logs-createTestData";

// Creates a Logging client
const logging = new Logging();
const log = logging.log(logName);

const resource = {
  // This example targets the "global" resource for simplicity
  type: "global",
};

function getRandomCustomerEmail(firstName, lastName) {
  const provider = faker.internet.domainName();
  const email = faker.internet.email(firstName, lastName, provider);
  return email.toLowerCase();
}

function csvField(value) {
  return '"' + String(value).replace(/"/g, '""') + '"';
}

async function createTestData(recordCount) {
  const fileName = `customers_${recordCount}.csv`;
  const f = fs.createWriteStream(fileName);
  f.write("id,name,email,phone\n");
  for (let i = 0; i < recordCount; i++) {
    const id = randomUUID();
    const firstName = faker.name.firstName();
    const lastName = faker.name.lastName();
    const name = `${firstName} ${lastName}`;
    const email = getRandomCustomerEmail(firstName, lastName);
    const phone = faker.phone.phoneNumber();
    f.write([id, name, email, phone].map(csvField).join(",") + "\n");
  }
  await new Promise((resolve, reject) => {
    f.once("error", reject);
    f.end(resolve);
  });
  console.log(`Created file ${fileName} containing ${recordCount} records.`);
  // A text log entry
  const success_message = `Success: createTestData - Created file ${fileName} containing ${recordCount} records.`;
  const entry = log.entry(
    { resource: resource },
    {
      name: `${fileName}`,
      recordCount: `${recordCount}`,
      message: `${success_message}`,
    }
  );
  await log.write([entry]);
}

const recordCount = Number(process.argv[2]);
if (process.argv.length !== 3 || recordCount < 1 || !Number.isSafeInteger(recordCount)) {
  console.error("Include the number of test data records to create. Example:");
  console.error("    node createTestData.js 100");
  process.exit(1);
}

createTestData(recordCount).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
