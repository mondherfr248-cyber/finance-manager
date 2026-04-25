const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  // Admin user
  let existing = await prisma.user.findUnique({
    where: { email: "admin@finance.local" },
  });
  if (!existing) {
    const hash = await bcrypt.hash("admin123", 10);
    await prisma.user.create({
      data: {
        email: "admin@finance.local",
        password: hash,
        full_name: "Admin",
        role: "admin",
      },
    });
    console.log("Created admin user: admin@finance.local / admin123");
  } else {
    console.log("Admin user already exists.");
  }

  // Sample cash movements for dashboard (no unique constraint needed)
  const movements = [
    { type: "in", amount: "2500.00", category: "Payment", payment_method: "Bank", occurred_at: new Date(Date.now() - 7*24*60*60*1000) },
    { type: "out", amount: "1200.50", category: "Supplier", payment_method: "Cash", occurred_at: new Date(Date.now() - 5*24*60*60*1000) },
    { type: "in", amount: "1800.00", category: "Invoice", payment_method: "Transfer", occurred_at: new Date(Date.now() - 3*24*60*60*1000) },
    { type: "out", amount: "450.75", category: "Utilities", payment_method: "Card", occurred_at: new Date(Date.now() - 1*24*60*60*1000) },
    { type: "in", amount: "3200.00", category: "Payment", payment_method: "Cash", occurred_at: new Date() },
  ];

  for (const m of movements) {
    await prisma.cashMovement.create({
      data: m,
    }).catch(() => {}); // Ignore duplicates
  }
  console.log(`Seeded cash movements.`);

  // Sample expenses
  const expenses = [
    { title: "Office supplies", amount: "150.00", category: "Supplies", vendor: "OfficeMax", date: new Date(Date.now() - 10*24*60*60*1000) },
    { title: "Internet bill", amount: "89.99", category: "Utilities", vendor: "ISP", date: new Date(Date.now() - 2*24*60*60*1000) },
    { title: "Software license", amount: "299.00", category: "Software", vendor: "SaaS Co", date: new Date() },
  ];

  for (const e of expenses) {
    await prisma.expense.create({
      data: e,
    }).catch(() => {}); // Ignore duplicates
  }
  console.log(`Seeded expenses.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
