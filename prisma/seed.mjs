import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const initialListings = [
  {
    websiteUrl: 'https://vendoreye.com',
    domain: 'vendoreye.com',
    name: 'Vendoreye',
    description: 'Connect supplier discovery, qualification, sourcing and delivery with Vendoreye.',
    highestBid: 2001,
    clicks: 768,
    published: true,
    bidderEmail: 'founder@vendoreye.com',
  },
  {
    websiteUrl: 'https://unizone.one',
    domain: 'unizone.one',
    name: 'Unizone by Kath Ads',
    description: 'Join Unizone and start earning today',
    highestBid: 210,
    clicks: 712,
    published: true,
    bidderEmail: 'team@unizone.one',
  },
  {
    websiteUrl: 'https://foundersdesk.in',
    domain: 'foundersdesk.in',
    name: 'Founders Desk',
    description: 'A focused desk for founders, operators and early-stage teams.',
    highestBid: 199,
    clicks: 501,
    published: true,
    bidderEmail: 'hello@foundersdesk.in',
  },
  {
    websiteUrl: 'https://flowstack.dev',
    domain: 'flowstack.dev',
    name: 'Flowstack',
    description: 'Ship internal workflows without the busywork.',
    highestBid: 180,
    clicks: 389,
    published: true,
    bidderEmail: 'admin@flowstack.dev',
  },
  {
    websiteUrl: 'https://pixelnest.studio',
    domain: 'pixelnest.studio',
    name: 'Pixelnest',
    description: 'A compact creative studio for modern product teams.',
    highestBid: 165,
    clicks: 275,
    published: true,
    bidderEmail: 'design@pixelnest.studio',
  },
]

async function main() {
  console.log('Seeding initial listings...')
  for (const item of initialListings) {
    const existing = await prisma.listing.findUnique({
      where: { websiteUrl: item.websiteUrl },
    })

    if (!existing) {
      const listing = await prisma.listing.create({
        data: {
          websiteUrl: item.websiteUrl,
          domain: item.domain,
          name: item.name,
          description: item.description,
          highestBid: item.highestBid,
          clicks: item.clicks,
          published: item.published,
          bids: {
            create: {
              amount: item.highestBid,
              bidderEmail: item.bidderEmail,
              paymentStatus: 'PAID',
            },
          },
        },
      })
      console.log(`Created listing: ${listing.name}`)
    } else {
      console.log(`Listing already exists: ${existing.name}`)
    }
  }
  console.log('Seed completed successfully.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

