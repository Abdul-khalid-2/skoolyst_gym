const { build } = require('electron-builder');
const path = require('path');
const fs = require('fs-extra');

function log(msg) { 
  console.log(`\x1b[36m[INSTALLER]\x1b[0m ${msg}`); 
}

function error(msg) { 
  console.error(`\x1b[31m[ERROR]\x1b[0m ${msg}`); 
}

async function main() {
  const prepackagedDir = path.join(__dirname, 'skoolystfitnest-app-build', 'SkoolystFitness-win32-x64');
  
  if (!fs.existsSync(prepackagedDir)) {
    error('Packaged app not found! Run "npm run electron:pack" first.');
    process.exit(1);
  }
  
  log('Creating Windows installer from packaged app...');
  log(`Using prepackaged app from: ${prepackagedDir}`);
  
  // Check for .ico file (required for NSIS)
  const icoPath = path.join(__dirname, 'electron', 'icon.ico');
  const hasIco = fs.existsSync(icoPath);
  
  if (!hasIco) {
    log('⚠️ No icon.ico found in electron folder - using default Electron icon');
    log('   To add a custom icon, create electron/icon.ico (256x256 or larger)');
  }
  
  try {
    const nsisConfig = {
      oneClick: false,
      allowToChangeInstallationDirectory: true,
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      shortcutName: 'SkoolystFitness'
    };
    
    // Only add icon settings if .ico file exists
    if (hasIco) {
      nsisConfig.installerIcon = icoPath;
      nsisConfig.uninstallerIcon = icoPath;
    }
    
    const winConfig = {
      target: [
        {
          target: 'nsis',
          arch: ['x64']
        }
      ]
    };
    
    // Only add icon if .ico file exists
    if (hasIco) {
      winConfig.icon = icoPath;
    }
    
    const buildConfig = {
      appId: 'com.skoolystfitnest.desktop',
      productName: 'SkoolystFitness',
      directories: {
        output: 'release',
        buildResources: 'build-resources'
      },
      win: winConfig,
      nsis: nsisConfig,
      // Skip icon processing if no proper icon available
      electronDownload: {
        cache: path.join(__dirname, 'node_modules', '.cache', 'electron')
      }
    };
    
    // If no ico exists, explicitly tell electron-builder not to look for icon
    if (!hasIco) {
      // Create a temporary build resources folder if needed
      const buildResourcesDir = path.join(__dirname, 'build-resources');
      if (!fs.existsSync(buildResourcesDir)) {
        fs.ensureDirSync(buildResourcesDir);
      }
    }
    
    await build({
      prepackaged: prepackagedDir,
      win: ['nsis:x64'],
      config: buildConfig
    });
    
    log('');
    log('✅ ======================================');
    log('✅ Installer created successfully!');
    log('✅ ======================================');
    log('📦 Check the "release" folder for:');
    log('   - SkoolystFitness Setup 1.0.0.exe');
    log('');
    
  } catch (err) {
    error('Installer creation failed');
    error(err.message);
    if (err.stack) {
      console.error(err.stack);
    }
    process.exit(1);
  }
}

main();

