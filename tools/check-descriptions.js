// Checks that every "description" in the integration package is short enough.
// The ZIP upload still works with a longer description, but a description over
// 500 characters leaves the user stuck in the installation wizard. This project
// allows up to 499 (see docs/agent/04-file-naming-convention.md).
// Run from the repo root:
//   node tools/check-descriptions.js            checks every project (gmail, outlook)
//   node tools/check-descriptions.js gmail      checks one project
//   node tools/check-descriptions.js outlook      checks one project

const fs = require("fs");
const path = require("path");

const MAX_DESCRIPTION_LENGTH = 499;

const RESOURCE_FOLDER_NAMES = [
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

const ALL_PROJECT_NAMES = ["gmail", "outlook"];

// Returns the path of integration.json plus every resource .json file in the
// project's resource folders. Resource folders that do not exist are skipped.
function listJsonFilePaths(projectName) {
  const jsonFilePaths = [path.join(projectName, "integration.json")];

  for (const folderName of RESOURCE_FOLDER_NAMES) {
    const folderPath = path.join(projectName, folderName);
    if (!fs.existsSync(folderPath)) continue;

    for (const fileName of fs.readdirSync(folderPath)) {
      if (fileName.endsWith(".json")) {
        jsonFilePaths.push(path.join(folderPath, fileName));
      }
    }
  }

  return jsonFilePaths;
}

// Named projects are always checked. With no project names given, a project
// that has no integration.json yet (an empty scaffold) is skipped.
function chooseProjectNamesToCheck(projectNamesFromCommandLine) {
  if (projectNamesFromCommandLine.length > 0) {
    return projectNamesFromCommandLine;
  }

  return ALL_PROJECT_NAMES.filter((projectName) => {
    const hasIntegrationFile = fs.existsSync(path.join(projectName, "integration.json"));
    if (!hasIntegrationFile) {
      console.log(`Skipping ${projectName}/ (no integration.json yet)`);
    }
    return hasIntegrationFile;
  });
}

// Prints a message for each problem found with the file and returns how many
// problems that was (0 or 1).
function countProblemsInFile(jsonFilePath) {
  if (!fs.existsSync(jsonFilePath)) {
    console.log(`${jsonFilePath}: not found`);
    return 1;
  }

  let parsedResource;
  try {
    parsedResource = JSON.parse(fs.readFileSync(jsonFilePath, "utf8"));
  } catch {
    console.log(`${jsonFilePath}: not valid JSON`);
    return 1;
  }

  const descriptionLength = (parsedResource.description || "").length;
  if (descriptionLength > MAX_DESCRIPTION_LENGTH) {
    console.log(
      `${jsonFilePath}: description is ${descriptionLength} characters (max ${MAX_DESCRIPTION_LENGTH})`
    );
    return 1;
  }

  return 0;
}

function main() {
  const projectNamesFromCommandLine = process.argv.slice(2);
  const projectNamesToCheck = chooseProjectNamesToCheck(projectNamesFromCommandLine);
  const jsonFilePaths = projectNamesToCheck.flatMap(listJsonFilePaths);

  console.log(`Checking ${jsonFilePaths.length} file(s):`);
  for (const jsonFilePath of jsonFilePaths) {
    console.log(`  ${jsonFilePath}`);
  }

  let totalProblemCount = 0;
  for (const jsonFilePath of jsonFilePaths) {
    totalProblemCount += countProblemsInFile(jsonFilePath);
  }

  console.log(
    totalProblemCount > 0 ? `${totalProblemCount} problem(s) found.` : "All descriptions OK."
  );
  process.exitCode = totalProblemCount > 0 ? 1 : 0;
}

main();
