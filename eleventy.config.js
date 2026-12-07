require('dotenv').config()

const { EleventyHtmlBasePlugin } = require('@11ty/eleventy')

const date = require('./src/_filters/date')
const absoluteUrl = require('./src/_filters/absoluteUrl')
const validTags = require('./src/_filters/validTags')
const webcal = require('./src/_filters/webcal')
const { upcoming, past, limit, next } = require('./src/_filters/collections')

const { tagUrl, isIndexableTag } = require('./src/_methods/tags')
const showDate = require('./src/_methods/showDate')
const isPast = require('./src/_methods/isPast')

module.exports = config => {
  config.addPlugin(EleventyHtmlBasePlugin)
  config.addWatchTarget('./src/_assets/css')

  // filters…
  config.addFilter('date', date)
  config.addFilter('absoluteUrl', absoluteUrl)
  config.addFilter('validTags', validTags)
  config.addFilter('webcal', webcal)
  config.addFilter('isPast', isPast)
  config.addFilter('tagUrl', tagUrl)
  config.addFilter('isIndexableTag', isIndexableTag)

  // collections…
  config.addFilter('limit', limit)
  config.addFilter('upcoming', upcoming)
  config.addFilter('past', past)
  config.addFilter('next', next)
  config.addCollection('redirects', (collectionApi) => {
    return collectionApi.getAll().filter(item => item.data.redirectFrom)
  })
  config.addCollection('changelogEntries', (collectionApi) => {
    return collectionApi.getFilteredByTag('changelog')
      .sort((a, b) => b.date - a.date)
  })

  // methods…
  config.addNunjucksGlobal('showDate', showDate)
  config.addNunjucksGlobal('isPast', isPast)

  // shortcodes…
  config.addShortcode('year', () => new Date().getFullYear())

  config.addFilter('commaNumber', n => Number(n).toLocaleString('en-GB'))

  // converts a page URL like /euro-2024/spain-italy/ to euro-2024-spain-italy
  config.addFilter('ogImageSlug', (url) => url.replace(/^\/|\/$/g, '').replace(/\//g, '-'))

  config.addFilter('daysAgo', (dateStr) => {
    const { DateTime } = require('luxon')
    const past = DateTime.fromISO(dateStr)
    const now = DateTime.now()
    return Math.floor(now.diff(past, 'days').days)
  })

  config.addPassthroughCopy({
    'src/_assets/img': 'img',
    'src/_assets/js': 'js',
    'src/_headers': '_headers'
  })

  return {
    dir: {
      input: 'src',
      output: 'dist',
      data: '_data',
      includes: '_includes',
      layouts: '_layouts'
    }
  }
}
