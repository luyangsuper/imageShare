const CLOUD_ENV = 'cloud1-d2gbznggz69ba2654'



let inited = false



const initCloud = () => {

  if (inited || !wx.cloud) return

  wx.cloud.init({

    env: CLOUD_ENV,

    traceUser: true

  })

  inited = true

}



const getExt = (filePath = '') => {

  const match = filePath.match(/\.([a-zA-Z0-9]+)$/)

  return match ? `.${match[1].toLowerCase()}` : '.jpg'

}



const buildCloudPath = (category, subCategory, ext) => {

  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`

  if (category === '视频' || !subCategory) {

    return `media/${category}/${filename}`

  }

  return `media/${category}/${subCategory}/${filename}`

}



const needsResolve = (item) => {

  const fileId = item.fileId || item.id

  const url = item.url || ''

  return fileId && fileId.startsWith('cloud://') && (!url || url.startsWith('cloud://'))

}



const getTempFileURLBatch = (fileList) => {

  initCloud()

  return new Promise((resolve, reject) => {

    wx.cloud.getTempFileURL({

      fileList,

      success: resolve,

      fail: reject

    })

  })

}



const buildUrlMap = (fileList) => {

  const map = {}

  fileList.forEach((item) => {

    if (item.status === 0 && item.tempFileURL) {

      map[item.fileID] = item.tempFileURL

    }

  })

  return map

}



const getTempFileURL = async (fileId) => {

  if (!fileId || !fileId.startsWith('cloud://')) {

    return fileId

  }



  const result = await getTempFileURLBatch([fileId])

  const item = result.fileList && result.fileList[0]



  if (item && item.status === 0 && item.tempFileURL) {

    return item.tempFileURL

  }



  throw new Error((item && item.errMsg) || '获取临时链接失败')

}



const resolveMediaItem = async (item) => {
  if (!item) return item

  const fileIds = []
  if (needsResolve(item)) {
    fileIds.push(item.fileId || item.id)
  }

  if (item.type === 'pack' && Array.isArray(item.items)) {
    item.items.forEach((packItem) => {
      if (needsResolve(packItem)) {
        fileIds.push(packItem.fileId || packItem.id)
      }
    })
  }

  if (!fileIds.length) return item

  const result = await getTempFileURLBatch(fileIds)
  const urlMap = buildUrlMap(result.fileList || [])

  const resolved = { ...item }
  const mainId = item.fileId || item.id
  if (urlMap[mainId]) {
    resolved.url = urlMap[mainId]
  }

  if (resolved.type === 'pack' && Array.isArray(resolved.items)) {
    resolved.items = resolved.items.map((packItem) => {
      const id = packItem.fileId || packItem.id
      return {
        ...packItem,
        url: urlMap[id] || packItem.url
      }
    })
  }

  return resolved
}



const resolveMediaList = async (list) => {

  if (!list.length) return list



  const pending = list.filter(needsResolve)

  if (!pending.length) return list



  const fileIds = pending.map((item) => item.fileId || item.id)

  const result = await getTempFileURLBatch(fileIds)

  const urlMap = buildUrlMap(result.fileList || [])



  return list.map((item) => {

    const fileId = item.fileId || item.id

    return {

      ...item,

      url: urlMap[fileId] || item.url

    }

  })

}



const uploadFile = (cloudPath, filePath) => {

  initCloud()

  return new Promise((resolve, reject) => {

    wx.cloud.uploadFile({

      cloudPath,

      filePath,

      success: resolve,

      fail: reject

    })

  })

}



const deleteFile = (fileId) => {
  if (!fileId || !fileId.startsWith('cloud://')) {
    return Promise.resolve()
  }

  initCloud()
  return new Promise((resolve, reject) => {
    wx.cloud.deleteFile({
      fileList: [fileId],
      success: resolve,
      fail: reject
    })
  })
}

const deleteFiles = async (fileIds) => {
  const list = [...new Set((fileIds || []).filter((id) => id && id.startsWith('cloud://')))]
  if (!list.length) return

  initCloud()
  const batchSize = 50

  for (let i = 0; i < list.length; i += batchSize) {
    const batch = list.slice(i, i + batchSize)
    await new Promise((resolve, reject) => {
      wx.cloud.deleteFile({
        fileList: batch,
        success: resolve,
        fail: reject
      })
    })
  }
}



module.exports = {

  CLOUD_ENV,

  initCloud,

  getExt,

  buildCloudPath,

  uploadFile,

  deleteFile,
  deleteFiles,

  getTempFileURL,

  resolveMediaItem,

  resolveMediaList

}


