const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'public');
const destination = path.join(root, 'dist');
const requiredFiles = ['index.html', 'styles.css', 'app.js'];

if (!fs.existsSync(source)) {
  console.error('Error: no existe la carpeta public.');
  process.exit(1);
}

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(source, file))) {
    console.error(`Error: falta public/${file}.`);
    process.exit(1);
  }
}

fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true });

console.log('Interfaz preparada correctamente en dist/.');
console.log('Vercel publicará el panel y detectará automáticamente las funciones de api/.');
