/**
 * FAQ content shared by the home and pricing pages. Each entry also feeds the
 * FAQPage JSON-LD, so answers must be self-contained and accurate.
 */

export interface FaqItem {
  question: string;
  answer: string;
}

export const GENERAL_FAQ: FaqItem[] = [
  {
    question: 'What exactly does Schematics Board include?',
    answer:
      'A desktop workspace with board layout and bitmap viewing, schematic and circuit reference review, component placement maps, connector pinouts, and diode mode and voltage measurement baselines gathered from healthy boards.'
  },
  {
    question: 'Who is the software intended for?',
    answer:
      'Independent repair engineers, technicians and workshop teams who diagnose mobile, tablet and laptop hardware at board level and want structured reference material in one place.'
  },
  {
    question: 'Do I need to install anything else?',
    answer:
      'No. The desktop application is self-contained. You download it, purchase a licence key on this site, and paste the key into the activation screen.'
  },
  {
    question: 'How does activation work?',
    answer:
      'Enter your licence key in the application. It contacts our licence service, checks the plan, expiry and device binding, and returns an entitlement that unlocks the workspace. You can re-verify at any time without re-entering the key.'
  },
  {
    question: 'Can I use one licence on several computers?',
    answer:
      'Each plan includes a fixed number of device activations: two for the 6-month plan and three for the lifetime plan. If you replace hardware, contact support and we will help move the licence.'
  },
  {
    question: 'What happens when the 6-month plan ends?',
    answer:
      'Access continues for a short grace period so the application can prompt you to renew. After that, licensed views lock until a new key is issued. Nothing renews automatically and no card is stored.'
  },
  {
    question: 'Is the reference material licensed for commercial repair work?',
    answer:
      'Yes. A valid licence covers reference use in your own repair business, including paid customer repairs. Redistribution, resale or publishing the reference material is not permitted under the terms.'
  },
  {
    question: 'Do you offer refunds?',
    answer:
      'Yes, within 14 days of purchase provided the key has not been activated on more than one device. Full conditions are on the refund policy page.'
  }
];

export const PRICING_FAQ: FaqItem[] = [
  {
    question: 'Why is the lifetime plan a single payment?',
    answer:
      'The lifetime licence is a one-time purchase that never expires, including future catalogue updates. It is priced for technicians who plan to keep the tool as part of their permanent workflow.'
  },
  {
    question: 'Which payment methods are accepted?',
    answer:
      'Card and supported local methods are handled by our payment gateway. The gateway is the only party that sees your payment details; we store the order record and licence status, never card numbers.'
  },
  {
    question: 'Can I upgrade from 6-month to lifetime later?',
    answer:
      'Yes. Contact support with your existing order reference and we will apply the remaining value of your current plan to the lifetime price.'
  },
  {
    question: 'Is there a team or workshop plan?',
    answer:
      'Multiple-seat arrangements are handled directly. Contact support with the number of technicians and devices and we will prepare a quotation.'
  },
  {
    question: 'What if my key does not arrive?',
    answer:
      'Your key is shown immediately on the confirmation page after payment and is also emailed to the address used at checkout. If neither arrives, contact support with your order reference.'
  }
];

export const ALL_FAQ: FaqItem[] = [...GENERAL_FAQ, ...PRICING_FAQ];
