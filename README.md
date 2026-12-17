# Customer CSV to Firestore · Pet Theory lab

A CSV file can contain 1,000 rows while a database ends up with fewer than 1,000 customers. In this example each row's `id` becomes its Firestore document name. Two rows with the same ID would target the same document. The importer checks the full input for missing, repeated or slash-containing IDs before it opens a batch.

## Why validate before the first commit?

| Synthetic input | Expected writes |
| --- | --- |
| 500 unique rows | One full batch |
| 501 unique rows | 500 then 1 |
| 1,000 unique rows | Two full batches |
| Row 501 repeats row 1 | Reject the file before writing row 1 |

A duplicate at the end is easy to miss in a streaming importer. Here the up-front scan costs memory but keeps a malformed input file from producing a partial first batch. A subsequent network failure remains a different problem, since the database can already hold earlier commits.

The exercise can be tested completely in memory. The live importer writes to a cloud project and can incur charges.

<details>
<summary>Run the in-memory tests and follow the import path</summary>

## Run the offline exercise first

```sh
cd GenerateDataAndSaveToFirestore
node --test batches.test.js
```

Node 18+ is enough for this path. An in-memory stand-in records each batch. No Google account, npm installation or cloud access is involved. A file with 501 rows requires two batches, one with 500 records and one with a single record. With exactly 1,000 rows the expected partition is 500 plus 500, with no trailing empty commit.

## Follow the data

- [The generator](GenerateDataAndSaveToFirestore/createTestData.js) writes `id,name,email,phone` and assigns a random UUID to each synthetic customer.
- [The importer](GenerateDataAndSaveToFirestore/importTestData.js) reads CSV columns as strings and passes them to [the batch writer](GenerateDataAndSaveToFirestore/batches.js). It writes documents under `customers/{id}`.
- [The original lab notes](GenerateDataAndSaveToFirestore/README.md) cover the cloud environment and example IAM commands. The [package metadata](GenerateDataAndSaveToFirestore/package.json) identifies this as Pet Theory lab 01.

## Live-operation boundaries

Both CLI scripts use Google Cloud Logging. The importer also writes to the configured Firestore project. These operations can incur charges. Use a disposable project, synthetic records and permissions appropriate to that project. A second import can overwrite existing IDs, and a later batch failure does not roll back earlier commits. Preflight checks cover the input file, not records already in Firestore.

</details>
