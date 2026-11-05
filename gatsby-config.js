require('dotenv').config({ path: '.env.' + process.env.NODE_ENV })

/** @type {import('gatsby').GatsbyConfig} */
module.exports = {
  siteMetadata: {
    title: 'Ticket Fairy checkout sample',
    siteUrl: 'https://www.yourdomain.tld'
  }
}
