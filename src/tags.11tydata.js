const { isIndexableTag } = require('./_methods/tags')

module.exports = {
  eleventyComputed: {
    // Only competition, team and city pages are indexed; see src/_methods/tags.js.
    noindex: data => !isIndexableTag(data.tag)
  }
}
