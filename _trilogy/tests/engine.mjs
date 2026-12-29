import { build } from 'esbuild'
export async function engine(game) {
  const result = await build({
    entryPoints: ['src/' + game + '/engine.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    minify: false,
    charset: 'utf8',
  })
  return import(
    'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
  )
}
