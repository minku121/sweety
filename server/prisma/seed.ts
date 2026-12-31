import "dotenv/config";
import { PrismaClient, reading_slot } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

function d(dateStr: string) {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

async function main() {

  let user = await prisma.users.findUnique({
    where: { email: "minkuk602@gmail.com" },
  });

  if (!user) {
    const passwordHash = await bcrypt.hash("demo1234", 10);
    user = await prisma.users.upsert({
      where: { email: "demo@sweety.app" },
      update: {},
      create: {
        name: "Demo User",
        email: "demo@sweety.app",
        password_hash: passwordHash,
      },
    });
    console.log("Created/using demo account: demo@sweety.app / demo1234");
  } else {
    console.log(`Seeding demo readings for existing user: ${user.email}`);
  }

  const demoReadings: {
    reading_date: string;
    slot: reading_slot;
    value: number;
  }[] = [

      { reading_date: "2026-11-05", slot: "MORNING_FASTING", value: 94 },
      { reading_date: "2026-11-05", slot: "AFTER_BREAKFAST", value: 138 },
      { reading_date: "2026-11-05", slot: "AFTER_LUNCH", value: 152 },
      { reading_date: "2026-11-05", slot: "AFTER_DINNER", value: 129 },

      { reading_date: "2026-11-12", slot: "MORNING_FASTING", value: 88 },
      { reading_date: "2026-11-12", slot: "AFTER_BREAKFAST", value: 145 },
      { reading_date: "2026-11-12", slot: "AFTER_LUNCH", value: 192 }, // High
      { reading_date: "2026-11-12", slot: "AFTER_DINNER", value: 134 },

      { reading_date: "2026-11-20", slot: "MORNING_FASTING", value: 65 }, // Low
      { reading_date: "2026-11-20", slot: "AFTER_BREAKFAST", value: 122 },
      { reading_date: "2026-11-20", slot: "AFTER_LUNCH", value: 148 },
      { reading_date: "2026-11-20", slot: "AFTER_DINNER", value: 136 },

      { reading_date: "2026-11-28", slot: "MORNING_FASTING", value: 96 },
      { reading_date: "2026-11-28", slot: "AFTER_BREAKFAST", value: 141 },
      { reading_date: "2026-11-28", slot: "AFTER_LUNCH", value: 165 },
      { reading_date: "2026-11-28", slot: "AFTER_DINNER", value: 140 },

      // December 2026 (shows up in Month-to-date report + Last 4)
      { reading_date: "2026-12-03", slot: "MORNING_FASTING", value: 91 },
      { reading_date: "2026-12-03", slot: "AFTER_BREAKFAST", value: 132 },
      { reading_date: "2026-12-03", slot: "AFTER_LUNCH", value: 158 },
      { reading_date: "2026-12-03", slot: "AFTER_DINNER", value: 127 },

      { reading_date: "2026-12-10", slot: "MORNING_FASTING", value: 99 },
      { reading_date: "2026-12-10", slot: "AFTER_BREAKFAST", value: 186 }, // High
      { reading_date: "2026-12-10", slot: "AFTER_LUNCH", value: 162 },
      { reading_date: "2026-12-10", slot: "AFTER_DINNER", value: 131 },

      { reading_date: "2026-12-18", slot: "MORNING_FASTING", value: 86 },
      { reading_date: "2026-12-18", slot: "AFTER_BREAKFAST", value: 128 },
      { reading_date: "2026-12-18", slot: "AFTER_LUNCH", value: 144 },
      { reading_date: "2026-12-18", slot: "AFTER_DINNER", value: 118 },

      { reading_date: "2026-12-27", slot: "MORNING_FASTING", value: 92 },
      { reading_date: "2026-12-27", slot: "AFTER_BREAKFAST", value: 135 },
      { reading_date: "2026-12-27", slot: "AFTER_LUNCH", value: 149 },
      { reading_date: "2026-12-27", slot: "AFTER_DINNER", value: 124 },

      { reading_date: "2026-12-30", slot: "MORNING_FASTING", value: 90 },
      { reading_date: "2026-12-30", slot: "AFTER_BREAKFAST", value: 130 },
      { reading_date: "2026-12-30", slot: "AFTER_LUNCH", value: 155 },
      { reading_date: "2026-12-30", slot: "AFTER_DINNER", value: 126 },
    ];

  const result = await prisma.readings.createMany({
    data: demoReadings.map((r) => ({
      user_id: user.id,
      reading_date: d(r.reading_date),
      slot: r.slot,
      value: r.value,
    })),
    skipDuplicates: true,
  });

  console.log(`Seed complete: inserted ${result.count} new readings (skipped duplicates).`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
