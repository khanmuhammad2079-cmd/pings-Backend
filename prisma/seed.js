const { PrismaClient } = require("@prisma/client");
const { seedDatabase } = require("../src/services/seedData");

const prisma = new PrismaClient();

seedDatabase(prisma)
  .then((result) => console.log(result))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
