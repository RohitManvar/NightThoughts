// Bundles the real app for the browser, swapping only the native services.
const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(__dirname, 'dist');
const serve = process.argv.includes('--serve');

const mocks = {
  '/database/db': 'db',
  '/audioService': 'audioService',
  '/whisperService': 'whisperService',
  '/reminderService': 'reminderService',
  '/nativeBridge': 'nativeBridge',
};

const swapNativeServices = {
  name: 'swap-native-services',
  setup(build) {
    build.onResolve({ filter: /^\.{1,2}\// }, args => {
      if (args.importer.startsWith(__dirname)) return;
      const match = Object.keys(mocks).find(m => args.path.endsWith(m));
      if (match) return { path: path.join(__dirname, 'mocks', `${mocks[match]}.ts`) };
    });
  },
};

const options = {
  entryPoints: [path.join(__dirname, 'index.tsx')],
  outfile: path.join(out, 'app.js'),
  bundle: true,
  minify: !serve,
  alias: { 'react-native': 'react-native-web' },
  loader: { '.js': 'jsx', '.png': 'dataurl', '.ttf': 'file' },
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.json'],
  define: {
    'process.env.NODE_ENV': serve ? '"development"' : '"production"',
    __DEV__: String(serve),
    global: 'window',
  },
  plugins: [swapNativeServices],
  logLevel: 'info',
};

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
for (const file of ['index.html', 'icon.svg', 'preview.png']) {
  fs.copyFileSync(path.join(__dirname, file), path.join(out, file));
}
const appFonts = path.join(root, 'android/app/src/main/assets/fonts');
for (const font of fs.readdirSync(appFonts)) {
  fs.copyFileSync(path.join(appFonts, font), path.join(out, 'fonts', font));
}
fs.copyFileSync(
  path.join(root, 'node_modules/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf'),
  path.join(out, 'fonts/MaterialCommunityIcons.ttf'),
);

(async () => {
  if (!serve) return esbuild.build(options);
  const context = await esbuild.context(options);
  await context.serve({ servedir: out, port: 8090 });
})().catch(() => process.exit(1));
