module.exports={
 testDir:'tests',timeout:60000,
 use:{launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']}},
 snapshotPathTemplate:'{testDir}/baseline/{arg}{ext}',
 expect:{toHaveScreenshot:{maxDiffPixelRatio:.005}}
}
