import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = path.dirname(fileURLToPath(import.meta.url));
const applicationRoot = path.join(repositoryRoot, 'Guru Tech');
process.chdir(applicationRoot);
await import(new URL('./Guru Tech/index.js', import.meta.url));
