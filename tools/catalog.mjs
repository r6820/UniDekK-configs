#!/usr/bin/env node
/**
 * UniDekK のプラグインのカタログを作り、確かめる道具。Node.js 20 以降だけで動く。
 *
 *   node catalog.mjs init <カタログの ID> <カタログの名前>
 *   node catalog.mjs add <5 ファイルのフォルダ> [--folder 名前] [--notes 変更点]
 *   node catalog.mjs check [--since <git のコミット>]
 *
 * どれも、--catalog で catalog.json の場所を変えられる（省略すると、今のフォルダの catalog.json）。
 * 確かめるのは、一覧・バージョン・ハッシュのつながり。5 ファイルの中身は、アプリに取り込んで確かめる。
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { basename, dirname, join, posix, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const FILES = [
  'metadata.json',
  'scraping.json',
  'search-form.json',
  'card-editor.json',
  'deck-rules.json'
]
const ID = /^[a-z0-9][a-z0-9_-]{0,127}$/
/** Windows でフォルダの名前にできない ID。アプリも受け付けない。 */
const RESERVED = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/
const FOLDER = /^[A-Za-z0-9_][A-Za-z0-9_-]*$/
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const HASH = /^[a-f0-9]{64}$/

class Problem extends Error {}
const fail = (message) => {
  throw new Problem(message)
}
const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value)

function parse(text, label) {
  try {
    const value = JSON.parse(text)
    if (isObject(value)) return value
  } catch {
    // 下でまとめて知らせる。
  }
  return fail(`${label}: JSON のオブジェクトとして読めません。`)
}
function readJson(path, label = path) {
  if (!existsSync(path)) fail(`${label}: ファイルがありません。`)
  return parse(readFileSync(path, 'utf8'), label)
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
/** Git の改行コードの変換でハッシュが変わらないように、LF にそろえる。 */
const toLf = (bytes) => Buffer.from(bytes.toString('utf8').replaceAll('\r\n', '\n'), 'utf8')
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)

function compareVersions(a, b) {
  const [left, right] = [a, b].map((value) => value.split('.').map(BigInt))
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return left[i] > right[i] ? 1 : -1
  return 0
}

const isId = (value) => typeof value === 'string' && ID.test(value) && !RESERVED.test(value)

/** アプリが一覧を読むときと同じ、文の長さの検査。 */
function checkText(value, label, max, required = false) {
  if (value === undefined && !required) return
  if (typeof value !== 'string' || value.length > max || (required && !value))
    fail(
      `${label} は、${required ? '1〜' : ''}${max} 文字${required ? '' : 'まで'}の文字列で書いてください。`
    )
}
function checkSource(source) {
  if (!isId(source.id)) fail(`${source.name}: id の形が正しくありません。`)
  checkText(source.name, `${source.id} の name`, 300, true)
  checkText(source.description, `${source.name} の description`, 8000)
  if (String(source.versionsUrl).endsWith('/'))
    fail(`${source.name}: versionsUrl には、フォルダでなくファイルを書いてください。`)
}
function checkVersion(item, label) {
  if (!VERSION.test(item.version) || item.version.length > 128)
    fail(`${label}: version は 0.1.0 の形で書いてください。`)
  if (!Number.isInteger(item.configSchemaVersion) || item.configSchemaVersion < 1)
    fail(`${label}: configSchemaVersion は 1 以上の整数で書いてください。`)
  checkText(item.releaseNotes, `${label} の releaseNotes`, 8000)
  if (item.withdrawn !== undefined)
    checkText(item.withdrawn, `${label} の withdrawn（取り下げた理由）`, 1000, true)
  if (
    Object.entries(item.sha256 ?? {}).some(
      ([name, value]) => name.length > 200 || !HASH.test(value)
    )
  )
    fail(`${label}: sha256 の形が正しくありません。`)
}
function checkCount(list, label) {
  if (list.length > 2000) fail(`${label}: 2000 件までです。`)
}

/** シンボリックリンク（Windows のジャンクションも）は、指す先がフォルダの外かもしれないので使わない。 */
function refuseLink(path) {
  if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink())
    fail(`${path}: リンクは使えません。実物のファイルかフォルダを置いてください。`)
}

/** 一覧の中の相対パスを、base の下の場所にする。外へ出るものは受け付けない。 */
function inside(base, path, label) {
  let current = base
  for (const part of relativePath(path, label).split('/')) {
    current = join(current, part)
    refuseLink(current)
  }
  return current
}

function relativePath(path, label) {
  if (
    typeof path !== 'string' ||
    path.length > 1000 ||
    !/^(?:\.\/)?(?:[A-Za-z0-9_.+-]+\/)*[A-Za-z0-9_.+-]+\/?$/.test(path) ||
    path
      .replace(/^\.\//, '')
      .split('/')
      .some((part) => part === '.' || part === '..')
  )
    fail(`${label}: 相対パスの形が正しくありません（${path}）。`)
  return posix.normalize(path).replace(/\/$/, '')
}

function readCatalog(path) {
  refuseLink(path)
  const catalog = readJson(path, basename(path))
  if (catalog.schemaVersion !== 1) fail(`${basename(path)}: schemaVersion は 1 にしてください。`)
  if (!isId(catalog.id)) fail(`${basename(path)}: id の形が正しくありません。`)
  checkText(catalog.name, `${basename(path)} の name`, 300, true)
  checkText(catalog.description, `${basename(path)} の description`, 8000)
  if (!Array.isArray(catalog.sources)) fail(`${basename(path)}: sources の配列がありません。`)
  checkCount(catalog.sources, `${basename(path)} の sources`)
  return catalog
}

function readMetadata(text, label) {
  const metadata = parse(text, label)
  if (!isId(metadata.id)) fail(`${label}: id は、小文字の英数字・-・_ で書いてください。`)
  if (typeof metadata.name !== 'string' || !metadata.name) fail(`${label}: name がありません。`)
  if (!VERSION.test(metadata.version)) fail(`${label}: version は 0.1.0 の形で書いてください。`)
  if (!Number.isInteger(metadata.configSchemaVersion) || metadata.configSchemaVersion < 1)
    fail(`${label}: configSchemaVersion がありません。`)
  return metadata
}
const identityOf = (scraping) => JSON.stringify(scraping.identity ?? ['cardId'])

function init(catalogPath, [id, name]) {
  if (!isId(id) || !name)
    fail('使い方: node catalog.mjs init <カタログの ID（小文字の英数字・-・_）> <カタログの名前>')
  checkText(name, 'カタログの名前', 300, true)
  refuseLink(catalogPath)
  if (existsSync(catalogPath)) fail(`${catalogPath} は、もうあります。`)
  const attributes = join(dirname(catalogPath), '.gitattributes')
  refuseLink(attributes)
  mkdirSync(dirname(catalogPath), { recursive: true })
  writeJson(catalogPath, { schemaVersion: 1, id, name, sources: [] })
  console.log(`作りました: ${catalogPath}`)
  if (existsSync(attributes))
    console.log('.gitattributes に「sources/** -text」の行があるかを確かめてください。')
  else {
    writeFileSync(
      attributes,
      '# 改行コードが変わるとハッシュが合わなくなるので、変換させない。\nsources/** -text\n'
    )
    console.log(`作りました: ${attributes}`)
  }
}

function add(catalogPath, [folder], { folder: folderName, notes }) {
  if (!folder)
    fail('使い方: node catalog.mjs add <5 ファイルのフォルダ> [--folder 名前] [--notes 変更点]')
  const catalog = readCatalog(catalogPath)
  const root = dirname(catalogPath)
  const files = FILES.map((name) => {
    const path = join(folder, name)
    refuseLink(path)
    if (!existsSync(path)) fail(`${path}: ファイルがありません。5 つとも必要です。`)
    const bytes = toLf(readFileSync(path))
    parse(bytes.toString('utf8'), name)
    return { name, bytes }
  })
  const textOf = (name) => files.find((file) => file.name === name).bytes.toString('utf8')
  const { id, name, description, version, configSchemaVersion } = readMetadata(
    textOf('metadata.json'),
    'metadata.json'
  )

  let source = catalog.sources.find((item) => item.id === id)
  if (!source) {
    const name_ = folderName ?? basename(resolve(folder))
    if (!FOLDER.test(name_))
      fail(
        `カタログの中のフォルダの名前を、--folder で指定してください（半角の英数字・-・_。例: --folder my-cards）。`
      )
    source = {
      id,
      name,
      ...(description ? { description } : {}),
      versionsUrl: `sources/${name_}/versions.json`
    }
    if (existsSync(join(root, source.versionsUrl)))
      fail(
        `${source.versionsUrl} は、別のプラグインが使っています。--folder で別の名前にしてください。`
      )
    catalog.sources.push(source)
  } else if (folderName)
    fail('カタログにあるプラグインのフォルダは変えられません。--folder を外してください。')
  // 一覧の表示は、最新のバージョンに合わせる。
  source.name = name
  if (description) source.description = description
  else delete source.description
  checkSource(source)
  checkCount(catalog.sources, 'カタログのプラグイン')

  const versionsPath = inside(root, source.versionsUrl, `${name} の versionsUrl`)
  const history = existsSync(versionsPath)
    ? readJson(versionsPath, source.versionsUrl)
    : { schemaVersion: 1, sourceId: id, versions: [] }
  if (history.sourceId !== id) fail(`${source.versionsUrl}: sourceId が ${id} ではありません。`)
  for (const item of history.versions) {
    if (compareVersions(version, item.version) <= 0)
      fail(
        `v${item.version} がもうあります。metadata.json の version を、それより大きくしてください（今は ${version}）。`
      )
  }
  const [latest] = [...history.versions].sort((a, b) => compareVersions(b.version, a.version))
  if (latest) {
    const directory = inside(
      dirname(versionsPath),
      latest.directory,
      `v${latest.version} の directory`
    )
    const before = readJson(inside(directory, 'scraping.json'))
    if (identityOf(before) !== identityOf(parse(textOf('scraping.json'), 'scraping.json')))
      fail(
        'scraping.json の identity が前のバージョンと違います。保存済みのデッキが別のカードを指すので、変えられません。'
      )
  }

  history.versions.unshift({
    version,
    configSchemaVersion,
    directory: `${version}/`,
    sha256: Object.fromEntries(files.map((file) => [file.name, hash(file.bytes)])),
    ...(notes ? { releaseNotes: notes } : {})
  })
  checkVersion(history.versions[0], `${name} v${version}`)
  checkCount(history.versions, `${name} のバージョン`)

  const target = inside(dirname(versionsPath), version, 'version')
  if (existsSync(target))
    fail(`${target} がもうあります。中身を確かめて、要らなければ消してください。`)
  // 途中で失敗しても半端なバージョンを残さない。片付けるのは、ここで作ったフォルダだけ。
  mkdirSync(dirname(target), { recursive: true })
  const work = mkdtempSync(join(dirname(target), '.adding-'))
  try {
    const staged = join(work, version)
    mkdirSync(staged)
    for (const file of files) writeFileSync(join(staged, file.name), file.bytes)
    renameSync(staged, target)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
  // 一覧に書けなければ、足したバージョンを戻す。残すと、直した後にやり直せない。
  const before = [versionsPath, catalogPath].map((path) => [
    path,
    existsSync(path) ? readFileSync(path) : undefined
  ])
  const written = []
  try {
    for (const [path, value] of [
      [versionsPath, history],
      [catalogPath, catalog]
    ]) {
      writeJson(path, value)
      written.push(path)
    }
  } catch (error) {
    for (const [path, bytes] of before)
      if (written.includes(path)) {
        if (bytes) writeFileSync(path, bytes)
        else rmSync(path, { force: true })
      }
    rmSync(target, { recursive: true, force: true })
    throw error
  }
  console.log(`${name} v${version} を足しました: ${relative(process.cwd(), target)}`)
}

function check(catalogPath, since) {
  const root = dirname(catalogPath)
  const catalog = readCatalog(catalogPath)
  const problems = []
  const attempt = (action) => {
    try {
      action()
    } catch (error) {
      if (!(error instanceof Problem)) throw error
      problems.push(error.message)
    }
  }
  const ids = new Set()
  /** プラグインの id → 今のバージョンの一覧。フォルダの名前が変わっても、公開したバージョンと比べられるようにする。 */
  const histories = new Map()
  let count = 0
  for (const source of catalog.sources)
    attempt(() => {
      checkSource(source)
      if (ids.has(source.id))
        fail(`${source.name}: 同じ id のプラグインが 2 つあります（${source.id}）。`)
      ids.add(source.id)
      const versionsPath = inside(root, source.versionsUrl, `${source.name} の versionsUrl`)
      const history = readJson(versionsPath, source.versionsUrl)
      if (history.schemaVersion !== 1)
        fail(`${source.versionsUrl}: schemaVersion は 1 にしてください。`)
      if (history.sourceId !== source.id)
        fail(`${source.versionsUrl}: sourceId がカタログの id と違います。`)
      if (!Array.isArray(history.versions) || !history.versions.length)
        fail(`${source.versionsUrl}: バージョンがありません。`)
      checkCount(history.versions, source.versionsUrl)
      histories.set(source.id, history.versions)
      const seen = new Set()
      const identities = new Set()
      for (const item of history.versions)
        attempt(() => {
          const label = `${source.name} v${item.version}`
          checkVersion(item, label)
          if (seen.has(item.version)) fail(`${label}: 同じバージョンが 2 つあります。`)
          seen.add(item.version)
          count++
          const directory = inside(dirname(versionsPath), item.directory, `${label} の directory`)
          if (!item.directory.endsWith('/'))
            fail(`${label}: directory の終わりに / を付けてください。`)
          for (const name of FILES)
            attempt(() => {
              const path = inside(directory, name)
              if (!existsSync(path)) fail(`${label}: ${name} がありません。`)
              const bytes = readFileSync(path)
              const expected = item.sha256?.[name]
              if (!HASH.test(expected ?? '')) fail(`${label}: ${name} の sha256 がありません。`)
              if (hash(bytes) !== expected)
                fail(
                  hash(toLf(bytes)) === expected
                    ? `${label}: ${name} の改行コードが変わっています。.gitattributes に「sources/** -text」と書いて、LF に戻してください。`
                    : `${label}: ${name} の中身が sha256 と違います。公開したバージョンは変えずに、新しいバージョンを足してください。`
                )
              parse(bytes.toString('utf8'), `${label}: ${name}`)
            })
          const metadata = readMetadata(
            readFileSync(join(directory, 'metadata.json'), 'utf8'),
            `${label}: metadata.json`
          )
          for (const key of ['version', 'configSchemaVersion'])
            if (metadata[key] !== item[key])
              fail(`${label}: metadata.json の ${key} が一覧と違います。`)
          if (metadata.id !== source.id)
            fail(`${label}: metadata.json の id がカタログと違います。`)
          identities.add(identityOf(readJson(join(directory, 'scraping.json'))))
        })
      if (identities.size > 1) fail(`${source.name}: identity がバージョンによって違います。`)
    })
  if (since) attempt(() => checkPublished(catalogPath, since, ids, histories, attempt))
  if (problems.length) fail(problems.map((problem) => `- ${problem}`).join('\n'))
  console.log(`問題ありません: プラグイン ${catalog.sources.length} 件、バージョン ${count} 件`)
}

/** 前のコミットのカタログにあったプラグインとバージョンが、消えたり変わったりしていないかを確かめる。 */
function checkPublished(catalogPath, since, ids, histories, attempt) {
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: dirname(catalogPath),
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore']
    })
  try {
    git('rev-parse', '--verify', `${since}^{commit}`)
  } catch {
    fail(`git のコミット ${since} が見つかりません。`)
  }
  const show = (path) => {
    try {
      return git('show', `${since}:./${path}`)
    } catch {
      return undefined
    }
  }
  const catalogName = basename(catalogPath)
  const text = show(catalogName)
  if (text === undefined) {
    console.log(`${since} には ${catalogName} が無いので、公開したバージョンとは比べていません。`)
    return
  }
  const { sources } = parse(text, `${since} の ${catalogName}`)
  if (!Array.isArray(sources)) fail(`${since} の ${catalogName}: sources の配列がありません。`)
  for (const source of sources)
    attempt(() => {
      if (!ids.has(source.id))
        fail(
          `${source.name}（${source.id}）: 公開したプラグインがカタログから消えています。取り下げるときは、消さずに、すべてのバージョンに withdrawn を書いてください。`
        )
      const versions = histories.get(source.id)
      if (!versions) return // 今のバージョンの一覧が読めないことは、もう知らせている。
      const label = `${since} の ${source.versionsUrl}`
      const old = show(relativePath(source.versionsUrl, label))
      if (old === undefined) fail(`${label}: ファイルがありません。`)
      const published = parse(old, label).versions
      if (!Array.isArray(published)) fail(`${label}: バージョンがありません。`)
      for (const { version, sha256 } of published)
        attempt(() => {
          const now = versions.find((item) => item.version === version)
          if (!now)
            fail(
              `${source.name} v${version}: 公開したバージョンが消えています。取り下げるときは、消さずに withdrawn を書いてください。`
            )
          if (FILES.some((file) => now.sha256?.[file] !== sha256?.[file]))
            fail(
              `${source.name} v${version}: 公開したバージョンの中身が変わっています。戻して、新しいバージョンを足してください。`
            )
        })
    })
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      catalog: { type: 'string', default: 'catalog.json' },
      folder: { type: 'string' },
      notes: { type: 'string' },
      since: { type: 'string' }
    }
  })
  const [command, ...rest] = positionals
  const catalogPath = resolve(values.catalog)
  if (command === 'init') init(catalogPath, rest)
  else if (command === 'add') add(catalogPath, rest, values)
  else if (command === 'check') check(catalogPath, values.since)
  else fail('使い方: node catalog.mjs init | add | check（詳しくは、このファイルの先頭）')
} catch (error) {
  if (!(error instanceof Problem) && !String(error?.code).startsWith('ERR_PARSE_ARGS')) throw error
  console.error(error.message)
  process.exitCode = 1
}
