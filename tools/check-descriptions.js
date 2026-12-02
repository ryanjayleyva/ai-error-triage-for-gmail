// Checks that every "description" in the integration package is short enough.
// Over 500 characters breaks the ZIP upload. This project allows up to 499
// (see PLAN.md, "Additional important rules for this project only").
// Run from the repo root: node tools/check-descriptions.js

const fs = require("fs");
const path = require("path");

const MAX_DESCRIPTION_LENGTH = 499;
const RESOURCE_FOLDERS = [
  "asynchelpers",
  "connections",
  "ediprofiles",
  "exports",
  "filedefinitions",
  "flows",
  "imports",
  "lookupcaches",
  "scripts",
  "topics",
];

function findJsonFiles() {
  const jsonFiles = ["integration.json"];

  for (const folder of RESOURCE_FOLDERS) {
    if (!fs.existsSync(folder)) continue;

    for (const fileName of fs.readdirSync(folder)) {
      if (fileName.endsWith(".json")) {
        jsonFiles.push(path.join(folder, fileName));
      }
    }
  }

  return jsonFiles;
}

const jsonFiles = findJsonFiles();

console.log(`Checking ${jsonFiles.length} file(s):`);
for (const filePath of jsonFiles) {
  console.log(`  ${filePath}`);
}

let problemCount = 0;

for (const filePath of jsonFiles) {
  if (!fs.existsSync(filePath)) {
    console.log(`${filePath}: not found`);
    problemCount++;
    continue;
  }

  let resource;
  try {
    resource = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    console.log(`${filePath}: not valid JSON`);
    problemCount++;
    continue;
  }

  const descriptionLength = (resource.description || "").length;
  if (descriptionLength > MAX_DESCRIPTION_LENGTH) {
    console.log(
      `${filePath}: description is ${descriptionLength} characters (max ${MAX_DESCRIPTION_LENGTH})`
    );
    problemCount++;
  }
}

console.log(problemCount ? `${problemCount} problem(s) found.` : "All descriptions OK.");
process.exitCode = problemCount ? 1 : 0;
