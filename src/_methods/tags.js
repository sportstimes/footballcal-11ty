// Shared rules for tag pages: where each tag's page lives, and whether
// search engines should index it.
//
// Indexing policy: competitions, teams and host cities are indexed. Every
// other tag page (groups, rounds, stadiums, league names…) stays live for
// visitors but is marked noindex and left out of the sitemap.

const competitions = require('../_data/competitions.json')
const teams = require('../_data/teams.js')
const cities = require('../_data/cities.json')

// Eleventy's own `slugify` filter, so URLs match src/tags.md permalinks exactly
// (e.g. "Türkiye" → "tuerkiye").
const slugify = require('@11ty/eleventy/src/Filters/Slugify')

const findCompetition = tag => competitions.find(c => c.title === tag || c.shortTitle === tag)

const isCompetition = tag => Boolean(findCompetition(tag))
const isTeam = tag => Object.prototype.hasOwnProperty.call(teams, tag)
const isCity = tag => cities.includes(tag)

const isIndexableTag = tag => isCompetition(tag) || isTeam(tag) || isCity(tag)

// Competition hubs can be nested (e.g. /efl/derby-county/), so use their
// configured path; every other tag page lives at /<slug>/ (see src/tags.md).
const tagUrl = tag => {
  const competition = findCompetition(tag)
  return competition ? competition.path : `/${slugify(tag)}/`
}

module.exports = { isIndexableTag, tagUrl, slugify }
