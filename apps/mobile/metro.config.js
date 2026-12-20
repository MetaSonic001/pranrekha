// Lets the app import the shared, tested domain logic from packages/shared (crash detector, RG1 codec).
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const repoRoot = path.resolve(projectRoot, "../..");
const config = getDefaultConfig(projectRoot);

config.watchFolders = [path.resolve(repoRoot, "packages/shared")];
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, "node_modules"), path.resolve(repoRoot, "node_modules")];
config.resolver.extraNodeModules = { "@pranrekha/shared": path.resolve(repoRoot, "packages/shared/src") };
config.resolver.disableHierarchicalLookup = false;

module.exports = config;
