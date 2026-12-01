import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const webRequire = createRequire(resolve(rootDir, 'web', 'package.json'));
const JSZip = webRequire('jszip');

const args = new Set(process.argv.slice(2));
const skipChecks = args.has('--skip-checks');
const skipDesktop = args.has('--skip-desktop');

function run(command, cwd = rootDir) {
  console.log(`\n> ${command}`);
  execSync(command, { cwd, stdio: 'inherit' });
}

function addDirectoryToZip(zip, sourceDir, baseDir = sourceDir) {
  for (const entry of readdirSync(sourceDir)) {
    const fullPath = join(sourceDir, entry);
    const relPath = relative(baseDir, fullPath).replace(/\\/g, '/');
    const st = statSync(fullPath);
    if (st.isDirectory()) {
      addDirectoryToZip(zip.folder(entry), fullPath, fullPath);
    } else {
      zip.file(relPath, readFileSync(fullPath));
    }
  }
}

async function writeZipFromDir(sourceDir, outZipPath) {
  const zip = new JSZip();
  addDirectoryToZip(zip, sourceDir);
  await new Promise((resolvePromise, rejectPromise) => {
    zip
      .generateNodeStream({
        type: 'nodebuffer',
        streamFiles: true,
        compression: 'DEFLATE',
        compressionOptions: { level: 9 },
      })
      .pipe(createWriteStream(outZipPath))
      .on('finish', resolvePromise)
      .on('error', rejectPromise);
  });
}

function sha256File(filePath) {
  const hash = createHash('sha256');
  hash.update(readFileSync(filePath));
  return hash.digest('hex');
}

async function main() {
  const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
  const version = pkg.version || '1.0.0';
  const releaseDir = resolve(rootDir, 'release');
  const portableDir = resolve(rootDir, 'dist-portable', 'win-x64');

  console.log(`=== Packaging ClearDock v${version} ===`);

  if (!skipChecks) {
    run('npm run lint');
    run('npm test');
  }

  run('npm --prefix web run build');

  if (!skipDesktop) {
    rmSync(portableDir, { recursive: true, force: true });
    mkdirSync(portableDir, { recursive: true });
    run(
      `dotnet publish "src/dotnet/Acr.Desktop/Acr.Desktop.csproj" -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:EnableCompressionInSingleFile=true -p:EnableWindowsTargeting=true -p:DebugType=none -p:DebugSymbols=false -o "${portableDir}"`
    );
  }

  rmSync(releaseDir, { recursive: true, force: true });
  mkdirSync(releaseDir, { recursive: true });

  const artifacts = [];

  const webDistDir = resolve(rootDir, 'web', 'dist');
  if (!existsSync(webDistDir)) {
    throw new Error(`Expected built web bundle at ${webDistDir}`);
  }
  const webZipName = `cleardock-web-v${version}.zip`;
  const webZipPath = resolve(releaseDir, webZipName);
  await writeZipFromDir(webDistDir, webZipPath);
  artifacts.push(webZipName);

  if (!skipDesktop && existsSync(portableDir)) {
    const desktopZipName = `cleardock-desktop-win-x64-v${version}.zip`;
    const desktopZipPath = resolve(releaseDir, desktopZipName);
    await writeZipFromDir(portableDir, desktopZipPath);
    artifacts.push(desktopZipName);
  }

  const checksumLines = artifacts.map((fileName) => {
    const digest = sha256File(resolve(releaseDir, fileName));
    return `${digest}  ${fileName}`;
  });
  writeFileSync(
    resolve(releaseDir, 'SHA256SUMS.txt'),
    `${checksumLines.join('\n')}\n`,
    'utf8'
  );

  console.log('\n=== Release Artifacts Ready ===');
  for (const line of checksumLines) {
    console.log(line);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
