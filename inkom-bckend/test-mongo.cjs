
const fs = require("fs");
const { MongoClient } = require("mongodb");

const vars = fs.readFileSync(".dev.vars", "utf8");
const line = vars.split(/\r?\n/).find(
  item => item.trim().startsWith("MONGODB_URI=")
);

if (!line) {
  console.log("MONGODB_URI not found");
  process.exit(1);
}

const uri = line.substring(line.indexOf("=") + 1).trim();

async function test() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    await client.db("adventurers_club").command({ ping: 1 });
    console.log("MONGODB CONNECTION SUCCESSFUL");
  } catch (error) {
    console.log("MONGODB CONNECTION FAILED");
    console.log(error.name + ": " + error.message);
  } finally {
    await client.close().catch(() => {});
  }
}

test();
