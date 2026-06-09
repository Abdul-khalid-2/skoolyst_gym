const { build } = require('electron-builder');
const { execSync } = require('child_process');
const fs = require('fs-extra');
const path = require('path');

function log(msg) { 
  console.log(`\x1b[36m[INSTALLER]\x1b[0m ${msg}`); 
}

function error(msg) { 
  console.error(`\x1b[31m[ERROR]\x1b[0m ${msg}`); 
}

function run(command) { 
  log(`Running: ${command}`);
  execSync(command, { stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production' } }); 
}

// Recursively copy a module and its dependencies
function copyModuleWithDeps(moduleName, nodeModulesSource, nodeModulesTemp, copiedModules = new Set()) {
  if (copiedModules.has(moduleName)) return;
  
  const moduleSource = path.join(nodeModulesSource, moduleName);
  const moduleTemp = path.join(nodeModulesTemp, moduleName);
  
  if (!fs.existsSync(moduleSource)) {
    // Check if it's a scoped package
    if (moduleName.startsWith('@')) {
      return;
    }
    log(`⚠️ Module not found: ${moduleName}`);
    return;
  }
  
  copiedModules.add(moduleName);
  fs.copySync(moduleSource, moduleTemp, { dereference: true });
  log(`✅ Copied: ${moduleName}`);
  
  // Check for dependencies
  const pkgPath = path.join(moduleSource, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      const deps = Object.keys(pkg.dependencies || {});
      for (const dep of deps) {
        copyModuleWithDeps(dep, nodeModulesSource, nodeModulesTemp, copiedModules);
      }
    } catch (e) {
      // Ignore parse errors
    }
  }
}

async function main() {
  try {
    log('Building SkoolystFitness Installer...');
    
    // Clean previous temp folder
    const tempModulesPath = path.join(__dirname, 'temp-node-modules');
    if (fs.existsSync(tempModulesPath)) {
      fs.removeSync(tempModulesPath);
    }
    fs.ensureDirSync(tempModulesPath);
    
    // Build frontend
    log('Building frontend...');
    run('npm run build');
    
    // Compile Electron
    log('Compiling Electron...');
    run('npm run electron:compile');
    
    // Copy required node_modules for biometric scripts
    log('Preparing biometric dependencies...');
    const nodeModulesSource = path.join(__dirname, 'node_modules');
    
    // Copy node-zklib and all its dependencies
    const requiredModules = ['node-zklib'];
    const copiedModules = new Set();
    
    for (const mod of requiredModules) {
      copyModuleWithDeps(mod, nodeModulesSource, tempModulesPath, copiedModules);
    }
    
    log(`📦 Copied ${copiedModules.size} modules for biometric support`);
    
    // Build installer using electron-builder
    log('Creating Windows installer...');
    await build({
      win: ['nsis:x64'],
      config: {
        extends: null
      }
    });
    
    // Cleanup temp files
    log('Cleaning up temporary files...');
    if (fs.existsSync(tempModulesPath)) {
      fs.removeSync(tempModulesPath);
    }
    
    log('');
    log('✅ ======================================');
    log('✅ Installer created successfully!');
    log('✅ ======================================');
    log('📦 Check the "release" folder for:');
    log('   - SkoolystFitness Setup x.x.x.exe (installer)');
    log('   - win-unpacked/ (portable version)');
    log('');
    
  } catch (err) {
    error('Installer creation failed');
    error(err.message);
    if (err.stack) {
      console.error(err.stack);
    }
    
    // Cleanup on error
    const tempModulesPath = path.join(__dirname, 'temp-node-modules');
    if (fs.existsSync(tempModulesPath)) {
      fs.removeSync(tempModulesPath);
    }
    
    process.exit(1);
  }
}

main();