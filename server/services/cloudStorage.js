const cloudbase = require('@cloudbase/node-sdk')
const { TCB_ENV, TCB_SECRET_ID, TCB_SECRET_KEY } = require('../config')

let appInstance = null

function getCloudApp() {
  if (!TCB_SECRET_ID || !TCB_SECRET_KEY) return null
  if (!appInstance) {
    appInstance = cloudbase.init({
      env: TCB_ENV,
      secretId: TCB_SECRET_ID,
      secretKey: TCB_SECRET_KEY
    })
  }
  return appInstance
}

function isCloudStorageConfigured() {
  return !!getCloudApp()
}

async function resolveTempUrls(fileIds) {
  const ids = [...new Set(
    (fileIds || []).filter((id) => typeof id === 'string' && id.startsWith('cloud://'))
  )]
  if (!ids.length) return {}

  const app = getCloudApp()
  if (!app) return {}

  const map = {}
  const batchSize = 50

  for (let i = 0; i < ids.length; i += batchSize) {
    const batch = ids.slice(i, i + batchSize)
    const result = await app.getTempFileURL({ fileList: batch })
    ;(result.fileList || []).forEach((item) => {
      const id = item.fileID || item.fileId
      if (item.status === 0 && item.tempFileURL && id) {
        map[id] = item.tempFileURL
      }
    })
  }

  return map
}

async function attachTempUrlsToList(list) {
  const urlMap = await resolveTempUrls(list.map((item) => item.fileId || item.id))
  return list.map((item) => {
    const fileId = item.fileId || item.id
    const tempUrl = urlMap[fileId]
    return tempUrl ? { ...item, url: tempUrl } : item
  })
}

async function attachTempUrlToItem(item) {
  if (!item) return item

  const fileIds = [item.fileId || item.id]
  if (item.type === 'pack' && Array.isArray(item.items)) {
    item.items.forEach((packItem) => {
      if (packItem.fileId) fileIds.push(packItem.fileId)
    })
  }

  const urlMap = await resolveTempUrls(fileIds)
  const fileId = item.fileId || item.id
  const resolved = { ...item }

  if (urlMap[fileId]) {
    resolved.url = urlMap[fileId]
  }

  if (resolved.type === 'pack' && Array.isArray(resolved.items)) {
    resolved.items = resolved.items.map((packItem) => ({
      ...packItem,
      url: urlMap[packItem.fileId] || packItem.url
    }))
  }

  return resolved
}

module.exports = {
  isCloudStorageConfigured,
  resolveTempUrls,
  attachTempUrlsToList,
  attachTempUrlToItem
}
