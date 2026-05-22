import fs from 'fs';
import path from 'path';

const catalog = {
  '@replit/vite-plugin-cartographer': null,
  '@replit/vite-plugin-dev-banner': null,
  '@replit/vite-plugin-runtime-error-modal': null,
  '@tailwindcss/vite': '^4.1.14',
  '@tanstack/react-query': '^5.90.21',
  '@types/node': '^22.14.0',
  '@types/react': '^19.0.0',
  '@types/react-dom': '^19.0.0',
  '@vitejs/plugin-react': '^5.0.4',
  'class-variance-authority': '^0.7.1',
  'clsx': '^2.1.1',
  'drizzle-orm': '^0.45.2',
  'framer-motion': '^12.23.24',
  'lucide-react': '^0.545.0',
  'react': '19.1.0',
  'react-dom': '19.1.0',
  'tailwind-merge': '^3.3.1',
  'tailwindcss': '^4.1.14',
  'tsx': '^4.21.0',
  'vite': '^6.2.3',
  'wouter': '^3.3.5',
  'zod': '^3.25.76'
};

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file === 'node_modules' || file === '.git' || file === 'dist') continue;
      processDir(fullPath);
    } else if (file === 'package.json') {
      let content = fs.readFileSync(fullPath, 'utf-8');
      let json = JSON.parse(content);
      let changed = false;

      // Handle dependencies and devDependencies
      ['dependencies', 'devDependencies', 'peerDependencies'].forEach(depType => {
        if (json[depType]) {
          for (const pkg in json[depType]) {
            if (json[depType][pkg] === 'catalog:') {
              if (catalog[pkg] === null) {
                 delete json[depType][pkg]; // Remove replit stuff
                 changed = true;
              } else if (catalog[pkg]) {
                 json[depType][pkg] = catalog[pkg];
                 changed = true;
              }
            } else if (pkg.startsWith('@replit')) {
                 delete json[depType][pkg];
                 changed = true;
            }
          }
        }
      });
      // Handle workspace resolution: replace "workspace:*" with actual version
      ['dependencies', 'devDependencies'].forEach(depType => {
        if (json[depType]) {
          for (const pkg in json[depType]) {
            if (json[depType][pkg] === 'workspace:*') {
              json[depType][pkg] = '*';
              changed = true;
            }
          }
        }
      });

      if (changed) {
        fs.writeFileSync(fullPath, JSON.stringify(json, null, 2));
        console.log(`Updated ${fullPath}`);
      }
    }
  }
}

processDir('.');
