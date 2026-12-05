/**
 * Public hardware category overview.
 *
 * These cards describe the families of reference material available inside the
 * application. Copy stays factual: coverage areas and measurement types, never
 * vendor-restricted content or product keys.
 */

export interface HardwareCategory {
  slug: string;
  title: string;
  summary: string;
  /** Illustrative coverage counts shown as metadata, not marketing promises. */
  families: number;
  layouts: number;
  highlights: string[];
}

export const HARDWARE_CATEGORIES: HardwareCategory[] = [
  {
    slug: 'mobile-logic-boards',
    title: 'Mobile logic boards',
    summary:
      'Layered board views with component placement maps, connector pinouts and power rail checkpoints across common mobile platforms.',
    families: 18,
    layouts: 420,
    highlights: ['Layer views', 'Placement maps', 'Rail checkpoints']
  },
  {
    slug: 'power-management',
    title: 'Power management',
    summary:
      'Power management IC reference circuits, rail sequencing notes and expected measurement values for diagnosing no-boot and charging faults.',
    families: 12,
    layouts: 265,
    highlights: ['Rail sequencing', 'PMIC reference', 'No-boot paths']
  },
  {
    slug: 'tablet-mainboards',
    title: 'Tablet mainboards',
    summary:
      'Mainboard bitmaps with connector maps, shield boundaries and reference diode readings organised by generation.',
    families: 9,
    layouts: 180,
    highlights: ['Bitmaps', 'Connector maps', 'Diode readings']
  },
  {
    slug: 'laptop-power-delivery',
    title: 'Laptop power delivery',
    summary:
      'Charging controller circuits, USB-C power delivery paths and board-level measurement baselines for laptop repair work.',
    families: 11,
    layouts: 210,
    highlights: ['Charging circuits', 'USB-C PD', 'Measurement baselines']
  },
  {
    slug: 'display-and-touch',
    title: 'Display & touch interfaces',
    summary:
      'Display connector pinouts, touch controller reference diagrams and signal continuity checkpoints for panel-related faults.',
    families: 8,
    layouts: 145,
    highlights: ['Pinouts', 'Touch controllers', 'Continuity points']
  },
  {
    slug: 'camera-and-audio',
    title: 'Camera, audio & haptics',
    summary:
      'Camera connector references, audio codec layouts and haptic driver circuits with component identification maps.',
    families: 7,
    layouts: 120,
    highlights: ['Camera rails', 'Audio codecs', 'Haptic drivers']
  },
  {
    slug: 'measurement-baselines',
    title: 'Measurement baselines',
    summary:
      'Reference diode mode readings and voltage baselines captured from healthy boards, so a suspect reading has a known-good comparison.',
    families: 24,
    layouts: 640,
    highlights: ['Diode mode', 'Voltage baselines', 'Healthy comparisons']
  },
  {
    slug: 'component-identification',
    title: 'Component identification',
    summary:
      'Package marking references, component value lookups and cross-reference tables for identifying unlabelled parts on a board.',
    families: 6,
    layouts: 95,
    highlights: ['Package markings', 'Value lookups', 'Cross references']
  }
];

export const CATEGORY_STATS = [
  { label: 'Reference families', value: '95+' },
  { label: 'Board layouts indexed', value: '2,000+' },
  { label: 'Measurement baselines', value: '12,000+' },
  { label: 'Platforms covered', value: 'Mobile · Tablet · Laptop' }
];
