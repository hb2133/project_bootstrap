import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerSquirrel } from '@electron-forge/maker-squirrel';
import { MakerZIP } from '@electron-forge/maker-zip';
import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerRpm } from '@electron-forge/maker-rpm';
import { AutoUnpackNativesPlugin } from '@electron-forge/plugin-auto-unpack-natives';
import { WebpackPlugin } from '@electron-forge/plugin-webpack';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

import { PlacePackageReadme } from './packaging/PackageReadme';
import { mainConfig } from './webpack.main.config';
import { rendererConfig } from './webpack.renderer.config';

const config: ForgeConfig = {
  packagerConfig: {
    asar: true,
    // 실행 파일의 아이콘은 정하지 않는다. Electron의 기본 아이콘을 쓴다.
    // 생성에 쓰는 데이터. 새 프로젝트로 그대로 복사하는 파일이라 asar 밖 resources 폴더에 둔다.
    // templates에는 타입별 문서, 공용 문서, 애드온(templates/addons)이 함께 들어 있다.
    // bin에는 터미널에서 쓰는 실행 명령이 있다.
    extraResource: ['./templates', './bin'],
  },
  rebuildConfig: {},
  hooks: {
    // 묶은 폴더 맨 위에 안내 파일을 놓는다. Windows의 묶음에만 놓는다 (packaging/PackageReadme.ts).
    postPackage: async (_forgeConfig, packageResult) => {
      await PlacePackageReadme(packageResult.outputPaths, packageResult.platform);
    },
  },
  makers: [
    new MakerSquirrel({}),
    new MakerZIP({}, ['darwin']),
    new MakerRpm({}),
    new MakerDeb({}),
  ],
  plugins: [
    new AutoUnpackNativesPlugin({}),
    new WebpackPlugin({
      mainConfig,
      renderer: {
        config: rendererConfig,
        entryPoints: [
          {
            html: './src/index.html',
            js: './src/app/frontend/main.tsx',
            name: 'main_window',
            preload: {
              js: './src/preload.ts',
            },
          },
        ],
      },
    }),
    // Fuses are used to enable/disable various Electron functionality
    // at package time, before code signing the application
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};

export default config;
