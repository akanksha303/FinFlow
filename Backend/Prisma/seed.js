const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', description: 'Groceries, meals, snacks, and cafes' },
  { name: 'Transport', description: 'Commute, fuel, rides, and transit' },
  { name: 'Bills & Utilities', description: 'Rent, electricity, internet, and mobile' },
  { name: 'Shopping', description: 'Clothing, electronics, and personal goods' },
  { name: 'Health & Wellness', description: 'Medical, pharmacy, fitness, and care' },
  { name: 'Entertainment', description: 'Movies, subscriptions, outings, and hobbies' },
];

async function main() {
  for (const category of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: { description: category.description },
      create: {
        name: category.name,
        description: category.description,
        isDefault: true,
      },
    });
  }

  console.log('Seeded 6 default FinFlow categories.');
}

main()
  .catch((error) => {
    console.error('Error seeding categories:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });