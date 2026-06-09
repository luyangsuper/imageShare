const auth = require('./auth')
const cloud = require('./cloud')
const request = require('./request')
const { MAX_PACK_ITEMS } = require('./download')

const wxLogin = () => new Promise((resolve, reject) => {
  wx.login({ success: resolve, fail: reject })
})

const login = async () => {
  const loginRes = await wxLogin()
  if (!loginRes.code) throw new Error('获取登录凭证失败')

  const res = await request.post('/api/auth/login', { code: loginRes.code }, {}, false)
  if (res.code !== 0) throw new Error(res.message || '登录失败')

  auth.setAuth(res.data.token, res.data.user)
  return res.data.user
}

const fetchMe = () => request.get('/api/auth/me').then((res) => {
  if (res.code !== 0) throw new Error(res.message || '获取用户信息失败')
  auth.setAuth(auth.getToken(), res.data)
  return res.data
})

const logout = () => request.post('/api/auth/logout').finally(() => auth.clearAuth())

const getImages = async (page = 1, pageSize = 10, options = {}) => {
  const { category = '', keyword = '' } = options
  const res = await request.get('/api/images', { page, pageSize, category, keyword })
  if (res.code !== 0) throw new Error(res.message || '获取列表失败')
  const list = await cloud.resolveMediaList(res.data.list)
  return { list, hasMore: res.data.hasMore }
}

const getImageDetail = async (id) => {
  const res = await request.get(`/api/images/${encodeURIComponent(id)}`)
  if (res.code !== 0) throw new Error(res.message || '获取详情失败')
  return cloud.resolveMediaItem(res.data)
}

const uploadFileToCloud = async (filePath, category, subCategory) => {
  const cloudPath = cloud.buildCloudPath(category, subCategory, cloud.getExt(filePath))
  const uploadRes = await cloud.uploadFile(cloudPath, filePath)
  return uploadRes.fileID
}

const reportProgress = (onProgress, payload) => {
  if (onProgress) onProgress(payload)
}

const uploadImage = async ({ filePath, title, description, category, subCategory, onProgress }) => {
  if (!auth.getToken()) throw new Error('请先登录')

  const total = 2
  reportProgress(onProgress, { done: 0, total, phase: 'uploading', label: '上传文件中...' })

  const fileId = await uploadFileToCloud(filePath, category, subCategory)

  reportProgress(onProgress, { done: 1, total, phase: 'saving', label: '保存信息中...' })

  const res = await request.post('/api/admin/media', {
    fileId,
    title: title || '',
    description: description || '',
    category: category || '壁纸',
    subCategory: subCategory || '',
    type: category === '视频' ? 'video' : 'image'
  })

  if (res.code !== 0) {
    await cloud.deleteFile(fileId).catch(() => {})
    throw new Error(res.message || '保存信息失败')
  }

  reportProgress(onProgress, { done: 2, total, phase: 'done', label: '上传完成' })
  return res.data
}

const uploadPack = async ({
  previewPath,
  itemPaths,
  title,
  description,
  category,
  subCategory,
  onProgress
}) => {
  if (!auth.getToken()) throw new Error('请先登录')

  const paths = (itemPaths || []).filter(Boolean)
  if (!previewPath) throw new Error('请选择预览图')
  if (!paths.length) throw new Error('请至少选择一张表情包')
  if (paths.length > MAX_PACK_ITEMS) throw new Error(`最多上传 ${MAX_PACK_ITEMS} 张`)

  const uploadedIds = []
  const total = 1 + paths.length + 1
  let done = 0

  const report = (phase, label) => {
    if (onProgress) onProgress({ done, total, phase, label })
  }

  try {
    report('uploading', '上传预览图...')
    const previewFileId = await uploadFileToCloud(previewPath, category, subCategory)
    uploadedIds.push(previewFileId)
    done += 1
    report('uploading', `上传表情包 ${done}/${paths.length + 1}`)

    const itemFileIds = []
    for (const filePath of paths) {
      const fileId = await uploadFileToCloud(filePath, category, subCategory)
      itemFileIds.push(fileId)
      uploadedIds.push(fileId)
      done += 1
      report('uploading', `上传表情包 ${done}/${paths.length + 1}`)
    }

    report('saving', '保存套装信息...')
    const res = await request.post('/api/admin/media/pack', {
      previewFileId,
      itemFileIds,
      title: title || '',
      description: description || '',
      category,
      subCategory
    })

    if (res.code !== 0) {
      throw new Error(res.message || '保存套装失败')
    }

    done = total
    report('done', '上传完成')
    return res.data
  } catch (err) {
    await cloud.deleteFiles(uploadedIds).catch(() => {})
    throw err
  }
}

const updateMedia = async ({
  id,
  title,
  description,
  category,
  subCategory,
  type,
  filePath,
  previewPath,
  packItems,
  onProgress
}) => {
  if (!auth.getToken()) throw new Error('请先登录')

  const mediaType = type || (category === '视频' ? 'video' : 'image')
  const payload = { title, description, category, subCategory, type: mediaType }
  const uploadedIds = []
  const newPackItems = Array.isArray(packItems)
    ? packItems.filter((item) => item && (item.path || item.fileId))
    : []
  const uploadCount = (filePath ? 1 : 0)
    + (previewPath ? 1 : 0)
    + newPackItems.filter((item) => item.path).length
  const total = uploadCount + 1
  let done = 0

  const report = (label) => {
    if (onProgress) {
      onProgress({
        done,
        total,
        phase: done >= total ? 'done' : 'uploading',
        label
      })
    }
  }

  try {
    if (filePath) {
      report('上传新文件中...')
      payload.fileId = await uploadFileToCloud(filePath, category, subCategory)
      uploadedIds.push(payload.fileId)
      done += 1
    }

    if (previewPath) {
      report('上传预览图...')
      payload.previewFileId = await uploadFileToCloud(previewPath, category, subCategory)
      uploadedIds.push(payload.previewFileId)
      done += 1
    }

    if (newPackItems.length) {
      const itemFileIds = []
      for (const item of newPackItems) {
        if (item.path) {
          done += 1
          report(`上传表情包 ${done}/${uploadCount || 1}`)
          const fileId = await uploadFileToCloud(item.path, category, subCategory)
          uploadedIds.push(fileId)
          itemFileIds.push(fileId)
        } else if (item.fileId) {
          itemFileIds.push(item.fileId)
        }
      }
      payload.itemFileIds = itemFileIds
    }

    report('保存修改中...')
    const res = await request.put(`/api/admin/media/${encodeURIComponent(id)}`, payload)
    if (res.code !== 0) {
      throw new Error(res.message || '更新失败')
    }

    done = total
    report('保存完成')

    const oldFileIds = (res.oldFileIds || []).filter(Boolean)
    if (oldFileIds.length) {
      await cloud.deleteFiles(oldFileIds).catch(() => {})
    }

    return res.data
  } catch (err) {
    await cloud.deleteFiles(uploadedIds).catch(() => {})
    throw err
  }
}

const deleteMedia = async (id) => {
  const res = await request.del(`/api/admin/media/${encodeURIComponent(id)}`)
  if (res.code !== 0) throw new Error(res.message || '删除失败')

  const fileIds = (res.data && res.data.fileIds) || [id]
  await cloud.deleteFiles(fileIds).catch(() => {})
  return res
}

module.exports = {
  login,
  fetchMe,
  logout,
  getImages,
  getImageDetail,
  uploadImage,
  uploadPack,
  updateMedia,
  deleteMedia,
  MAX_PACK_ITEMS
}
