const fs = require('fs-extra');
const path = require('path');
const { execSync } = require('child_process');
const packager = require('electron-packager');

function log(msg) { console.log(`\x1b[36m[PACK]\x1b[0m ${msg}`); }
function error(msg) { console.error(`\x1b[31m[ERROR]\x1b[0m ${msg}`); }
function run(command) { execSync(command, { stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production' } }); }

function removeReleaseFolder(folder) {
  try {
    fs.removeSync(folder);
    log(`Removed folder: ${folder}`);
  } catch (err) {
    error(`Could not remove folder: ${err.message}`);
  }
}

// Recursively copy a module and its production dependencies
function copyModuleWithDeps(moduleName, nodeModulesSource, nodeModulesDestination, copiedModules = new Set()) {
  if (copiedModules.has(moduleName)) return;
  
  // Handle scoped packages
  const modulePath = moduleName.startsWith('@') 
    ? moduleName 
    : moduleName;
  
  const moduleSource = path.join(nodeModulesSource, modulePath);
  const moduleDestination = path.join(nodeModulesDestination, modulePath);
  
  if (!fs.existsSync(moduleSource)) {
    // Module might be in a parent node_modules or doesn't exist
    return;
  }
  
  copiedModules.add(moduleName);
  fs.copySync(moduleSource, moduleDestination, { dereference: true });
  log(`  ✅ ${moduleName}`);
  
  // Check for dependencies
  const pkgPath = path.join(moduleSource, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      const deps = Object.keys(pkg.dependencies || {});
      for (const dep of deps) {
        copyModuleWithDeps(dep, nodeModulesSource, nodeModulesDestination, copiedModules);
      }
    } catch (e) {
      // Ignore parse errors
    }
  }
  
  return copiedModules;
}

async function main() {
  try {
    removeReleaseFolder('skoolystfitnest-app-build');

    log('Building frontend...');
    run('npm run build');

    log('Compiling Electron...');
    run('npm run electron:compile');

    log('Packaging Electron...');
    
    const appPaths = await packager({
      dir: '.',
      out: 'skoolystfitnest-app-build',
      overwrite: true,
      asar: false, // Don't use asar - easier for node_modules handling
      platform: 'win32',
      arch: 'x64',
      name: 'SkoolystFitness',
      ignore: [
        /^\/src($|\/)/,
        /^\/dist($|\/)/,
        /^\/android($|\/)/,
        /^\/\.git($|\/)/,
        /^\/\.vscode($|\/)/,
        /^\/temp-build($|\/)/,
        /^\/release($|\/)/,
        /^\/skoolystfitnest-app-build($|\/)/,
        /^\/build-resources($|\/)/,
        /^\/temp-node-modules($|\/)/,
        /^\/node_modules($|\/)/,  // We'll copy required modules manually
        /\.env$/,
        /\.gitignore$/,
        /\.md$/,
        /\.ts$/,
        /tsconfig\..*/,
        /vite\.config\..*/,
        /eslint\..*/,
        /electron-pack\..*/,
        /electron-build\..*/,
        /electron-installer\..*/,
        /create-installer\..*/,
      ]
    });

    log('✅ Packaging completed successfully!');

    const appPath = appPaths[0];
    const resourcesPath = path.join(appPath, 'resources', 'app');
    
    // Copy node-zklib and its dependencies to the app's node_modules
    const nodeModulesDestination = path.join(resourcesPath, 'node_modules');
    const nodeModulesSource = path.join(__dirname, 'node_modules');
    
    log('Copying required node_modules for biometric support...');
    fs.ensureDirSync(nodeModulesDestination);
    
    // Copy node-zklib and all its dependencies
    const copiedModules = new Set();
    copyModuleWithDeps('node-zklib', nodeModulesSource, nodeModulesDestination, copiedModules);
    
    log(`📦 Copied ${copiedModules.size} modules for biometric support`);
    
    // Verify the biometric.js file exists
    const biometricFile = path.join(resourcesPath, 'electron', 'biometric.js');
    if (fs.existsSync(biometricFile)) {
      log('✅ biometric.js exists');
    } else {
      error('❌ biometric.js missing - biometric functions may not work');
    }
    
    // Verify main.js exists
    const mainFile = path.join(resourcesPath, 'electron', 'main.js');
    if (fs.existsSync(mainFile)) {
      log('✅ main.js exists');
    } else {
      error('❌ main.js missing');
    }
    
    log('');
    log('✅ ======================================');
    log('✅ Packaging completed!');
    log('✅ ======================================');
    log(`📦 Output: ${appPath}`);
    log('');
    log('To create an installer, run: npm run electron:create-installer');
    log('');

  } catch (err) {
    error('Packaging failed');
    error(err.message);
    if (err.stack) {
      console.error(err.stack);
    }
    process.exit(1);
  }
}

main();
