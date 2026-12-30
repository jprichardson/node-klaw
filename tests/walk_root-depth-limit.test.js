const path = require('path')
const test = require('tape')
const klaw = require('../')

const root = path.parse(process.cwd()).root
const directories = ['', 'child', 'child/grandchild', 'child/grandchild/deep']

for (const depthLimit of [0, 1, 2, -1]) {
  test('should honor depthLimit ' + depthLimit + ' at a filesystem root', function (t) {
    const entries = new Map(directories.map((dir, index) => [
      path.join(root, dir),
      index + 1 < directories.length ? [path.basename(directories[index + 1])] : []
    ]))
    const readDirectories = []
    const items = []
    const mockFs = {
      stat (entry, callback) {
        process.nextTick(callback, null, { isDirectory: () => true })
      },
      readdir (entry, callback) {
        readDirectories.push(entry)
        process.nextTick(callback, null, entries.get(entry))
      }
    }

    klaw(root, { depthLimit, fs: mockFs })
      .on('data', item => items.push(item.path))
      .on('error', t.end)
      .on('end', function () {
        const expectedItems = depthLimit < 0 ? directories : directories.slice(0, depthLimit + 2)
        const expectedReads = depthLimit < 0 ? directories : directories.slice(0, depthLimit + 1)
        t.same(items, expectedItems.map(dir => path.join(root, dir)), 'returns only entries within the depth limit')
        t.same(readDirectories, expectedReads.map(dir => path.join(root, dir)), 'does not read directories beyond the depth limit')
        t.end()
      })
  })
}
