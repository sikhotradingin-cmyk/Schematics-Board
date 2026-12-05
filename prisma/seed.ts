/**
 * Seed data for Schematics Board.
 *
 * Contents are descriptive catalogue metadata only: family names, categories
 * and coverage summaries for legitimate hardware reference material.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type ModelSeed = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  summary: string;
  layoutCount: number;
  tags: string;
  sortOrder: number;
};

const models: ModelSeed[] = [
  {
    slug: 'mobile-logic-board-family-a',
    name: 'Mobile Logic Board — Family A',
    brand: 'Generic Mobile',
    category: 'Mobile Logic Boards',
    summary:
      'Layer-by-layer board views, component placement maps and power rail reference points for common mobile logic board families.',
    layoutCount: 42,
    tags: 'mobile,logic-board,power-rails,placement',
    sortOrder: 10
  },
  {
    slug: 'smartphone-power-management',
    name: 'Smartphone Power Management',
    brand: 'Generic Mobile',
    category: 'Power Management',
    summary:
      'Power management IC reference diagrams, rail sequencing notes and measurement points for diagnostics.',
    layoutCount: 28,
    tags: 'pmic,rails,sequencing,measurement',
    sortOrder: 20
  },
  {
    slug: 'tablet-mainboard-series',
    name: 'Tablet Mainboard Series',
    brand: 'Generic Tablet',
    category: 'Tablet Mainboards',
    summary:
      'Mainboard bitmap views with connector maps and reference diode readings across tablet generations.',
    layoutCount: 31,
    tags: 'tablet,mainboard,bitmap,diode',
    sortOrder: 30
  },
  {
    slug: 'laptop-charging-circuit',
    name: 'Laptop Charging Circuit',
    brand: 'Generic Laptop',
    category: 'Laptop Power Delivery',
    summary:
      'Charging controller reference circuits, USB-C power delivery paths and expected measurement values.',
    layoutCount: 24,
    tags: 'laptop,charging,usb-c,power-delivery',
    sortOrder: 40
  },
  {
    slug: 'display-and-touch-interface',
    name: 'Display & Touch Interface',
    brand: 'Generic Mobile',
    category: 'Display Interfaces',
    summary:
      'Display connector pinouts, touch controller reference diagrams and signal continuity checkpoints.',
    layoutCount: 19,
    tags: 'display,touch,connector,signals',
    sortOrder: 50
  },
  {
    slug: 'audio-and-haptics',
    name: 'Audio & Haptics',
    brand: 'Generic Mobile',
    category: 'Audio & Haptics',
    summary:
      'Audio codec reference layouts and haptic driver circuits with component identification maps.',
    layoutCount: 15,
    tags: 'audio,codec,haptics,components',
    sortOrder: 60
  },
  {
    slug: 'camera-subsystem-reference',
    name: 'Camera Subsystem Reference',
    brand: 'Generic Mobile',
    category: 'Camera Subsystems',
    summary:
      'Camera module connector references, supply rails and signal test points for fault isolation.',
    layoutCount: 22,
    tags: 'camera,connector,supply,test-points',
    sortOrder: 70
  },
  {
    slug: 'board-level-measurement-baselines',
    name: 'Board-Level Measurement Baselines',
    brand: 'Schematics Board',
    category: 'Measurement Baselines',
    summary:
      'Reference diode mode readings and expected voltage baselines gathered from healthy boards for comparison.',
    layoutCount: 56,
    tags: 'diode-mode,voltage,baseline,comparison',
    sortOrder: 80
  }
];

async function main() {
  for (const model of models) {
    await prisma.hardwareModel.upsert({
      where: { slug: model.slug },
      update: {
        name: model.name,
        brand: model.brand,
        category: model.category,
        summary: model.summary,
        layoutCount: model.layoutCount,
        tags: model.tags,
        sortOrder: model.sortOrder,
        published: true
      },
      create: { ...model, published: true }
    });
  }

  console.log(`Seeded ${models.length} hardware model families.`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
