const { CONTENT_DIR } = require('../db/index')
const mediaRepo = require('../db/media')

module.exports = {
  CONTENT_DIR,
  getImages: mediaRepo.getImages,
  getImageById: mediaRepo.getImageById,
  getCategories: mediaRepo.getCategories,
  createMedia: mediaRepo.createMedia,
  updateMedia: mediaRepo.updateMedia,
  deleteMedia: mediaRepo.deleteMedia
}
