/**
 * Refund Policy content.
 */

import type { LegalDocument } from './types';

export const refundPolicy: LegalDocument = {
  title: 'Refund Policy',
  description:
    'When a Schematics Board licence can be refunded, how to request one, and how activation affects eligibility.',
  summary:
    'You can request a refund within 14 days of purchase if your licence has not been activated on more than one device. Approved refunds are returned to the original payment method.',
  lastUpdated: '4 December 2025',
  sections: [
    {
      id: 'window',
      heading: '1. Refund window',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Refund requests are accepted within 14 calendar days of the original purchase date. The purchase date is shown on your order confirmation and in the order reference we issue at checkout.'
        },
        {
          kind: 'paragraph',
          text:
            'Requests made after the 14-day window may still be considered where required by your local consumer law, or where the software could not be used because of a fault on our side.'
        }
      ]
    },
    {
      id: 'eligibility',
      heading: '2. Eligibility',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A refund is normally available when all of the following are true:'
        },
        {
          kind: 'list',
          items: [
            'The request is made within 14 days of purchase.',
            'The licence key has been activated on no more than one device.',
            'The order was paid through our checkout and has a valid order reference.',
            'The request comes from the email address used at checkout, or from the purchaser with reasonable proof of purchase.'
          ]
        },
        {
          kind: 'callout',
          title: 'Why activation matters',
          text:
            'A licence key is delivered in full at the moment of purchase. Once a key is active on multiple devices the reference library has been accessed and cannot be recalled, so the purchase is treated as consumed.'
        }
      ]
    },
    {
      id: 'non-refundable',
      heading: '3. When a refund is not available',
      blocks: [
        {
          kind: 'list',
          items: [
            'The licence has been activated on more than one device.',
            'The request is made after the 14-day window and local law does not require otherwise.',
            'The licence was revoked because these terms were breached.',
            'The payment has already been charged back through the bank or card issuer.',
            'The complaint concerns hardware you repaired using the reference material, rather than the software itself.'
          ]
        }
      ]
    },
    {
      id: 'how-to-request',
      heading: '4. How to request a refund',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Email the support address listed in the footer with the subject "Refund request".',
            'Include your order reference and the email address used at checkout.',
            'Tell us briefly why the licence did not meet your needs — this helps us improve the product.',
            'If the key has been activated, confirm the device label so we can verify the activation count.'
          ]
        },
        {
          kind: 'paragraph',
          text:
            'You will receive an acknowledgement within two business days. Most decisions are communicated within five business days of a complete request.'
        }
      ]
    },
    {
      id: 'processing',
      heading: '5. How refunds are paid',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Approved refunds are returned to the original payment method through our payment gateway. We cannot refund to a different card or account.'
        },
        {
          kind: 'list',
          items: [
            'The refund covers the amount you paid for the licence.',
            'Bank or processor timing typically adds 5 to 10 business days before funds appear.',
            'Currency conversion differences applied by your bank are outside our control.',
            'On refund, the associated licence key is deactivated and its activations are released.'
          ]
        }
      ]
    },
    {
      id: 'faulty-software',
      heading: '6. If the software is faulty',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'If the application cannot be activated or does not function as described, contact support first. Most activation issues are resolved quickly, and a working licence is usually preferable to a refund.'
        },
        {
          kind: 'paragraph',
          text:
            'Where a defect cannot be resolved within a reasonable period, you are entitled to a refund regardless of the activation count.'
        }
      ]
    },
    {
      id: 'chargebacks',
      heading: '7. Chargebacks',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Please contact us before raising a chargeback with your bank. A chargeback initiated without contacting support will suspend the associated licence while the dispute is investigated. We will cooperate fully and provide order and activation records to the payment provider.'
        }
      ]
    },
    {
      id: 'contact',
      heading: '8. Contact',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Refund questions can be sent to the support address in the footer of this site. Include your order reference so we can locate the purchase immediately.'
        }
      ]
    }
  ]
};
