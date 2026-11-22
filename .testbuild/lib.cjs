const { execSync } = require('child_process');

try {
  // Verify the plugin manifest is valid JSON
  const manifest = JSON.parse(require('fs').readFileSync('manifest.json', 'utf8'));
  console.log('Plugin manifest valid:', manifest.name, manifest.version);
  
  // Check that all required files exist
  const requiredFiles = ['index.html', 'main.js', 'style.css', 'icon.svg', 'manifest.json'];
  const files = require('fs').readdirSync('.');
  const missing = requiredFiles.filter(f => !files.includes(f));
  
  if (missing.length > 0) {
    console.warn('Missing expected files:', missing);
  } else {
    console.log('All required plugin files present.');
  }
  
  process.exit(0);
} catch (err) {
  console.error('Verification failed:', err.message);
  process.exit(1);
}