// Checks that every "description" in the integration package is short enough.
// Over 500 characters breaks the ZIP upload. This project allows up to 499
// (see PLAN.md, "Additional important rules for this project only").
// Run from the repo root:
//   node tools/check-descriptions.js            checks every project (gmail, outlook)
//   node tools/check-descriptions.js gmail      checks one project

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

const PROJECTS = ["gmail", "outlook"];

function findJsonFiles(project) {
  const jsonFiles = [path.join(project, "integration.json")];

  for (const folder of RESOURCE_FOLDERS) {
    const folderPath = path.join(project, folder);
    if (!fs.existsSync(folderPath)) continue;

    for (const fileName of fs.readdirSync(folderPath)) {
      if (fileName.endsWith(".json")) {
        jsonFiles.push(path.join(folderPath, fileName));
      }
    }
  }

  return jsonFiles;
}

// Named projects are always checked. With no argument, a project that has no
// integration.json yet (an empty scaffold) is skipped.
const requested = process.argv.slice(2);
const projects = requested.length
  ? requested
  : PROJECTS.filter((project) => {
    const hasPackage = fs.existsSync(path.join(project, "integration.json"));
    if (!hasPackage) console.log(`Skipping ${project}/ (no integration.json yet)`);
    return hasPackage;
  });

const jsonFiles = projects.flatMap(findJsonFiles);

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
