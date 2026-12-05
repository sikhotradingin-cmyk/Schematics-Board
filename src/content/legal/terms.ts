/**
 * Terms & Conditions content.
 *
 * Defines the licence grant, permitted and prohibited use, activation limits,
 * and warranty position. Prohibited-use wording is framed positively around
 * authorised use rather than describing circumvention methods.
 */

import type { LegalDocument } from './types';

export const termsAndConditions: LegalDocument = {
  title: 'Terms & Conditions',
  description:
    'The agreement governing use of the Schematics Board website and licensed desktop application, including licence scope, activation limits and acceptable use.',
  summary:
    'A licence grants you the right to use the desktop application and its reference material in your own repair work. It does not transfer ownership of the material, and it may not be shared, resold or republished.',
  lastUpdated: '4 December 2025',
  sections: [
    {
      id: 'agreement',
      heading: '1. Agreement',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'These terms form a binding agreement between you and Schematics Board for use of this website and the licensed desktop application. By purchasing a licence, downloading the application or activating a key, you accept these terms.'
        },
        {
          kind: 'paragraph',
          text:
            'If you are accepting on behalf of a business, you confirm you have authority to bind that business.'
        }
      ]
    },
    {
      id: 'licence-grant',
      heading: '2. Licence grant',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'On payment and successful activation, we grant you a limited, non-exclusive, non-transferable licence to install and use the desktop application for your own repair and diagnostic work, including paid customer repairs.'
        },
        {
          kind: 'list',
          items: [
            'The 6-month licence is valid for 180 days from the issue date.',
            'The lifetime licence has no expiry date.',
            'Each licence permits a fixed number of device activations: two for the 6-month plan and three for the lifetime plan.',
            'The licence is personal to the purchasing individual or business entity.'
          ]
        }
      ]
    },
    {
      id: 'restrictions',
      heading: '3. Permitted and prohibited use',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Your licence covers reference and diagnostic use of the material. The following are not permitted:'
        },
        {
          kind: 'list',
          items: [
            'Copying, redistributing, reselling, sublicensing, publishing or publicly sharing the reference material or the application.',
            'Sharing licence keys, or activating a key on more devices than the plan allows.',
            'Removing or altering copyright, attribution or licence notices.',
            'Using the service to build a competing reference database or dataset.',
            'Attempting to interfere with licence validation, device binding or access controls.',
            'Using the service in breach of applicable law or third-party rights.'
          ]
        },
        {
          kind: 'callout',
          title: 'Scope of the reference material',
          text:
            'The application provides diagnostic reference material for independent repair work. It is a technical aid, not a substitute for professional judgement, and it does not authorise any activity that infringes the rights of hardware manufacturers or other parties.'
        }
      ]
    },
    {
      id: 'accounts',
      heading: '4. Orders, keys and activation',
      blocks: [
        {
          kind: 'list',
          items: [
            'Licence keys are issued after the payment provider confirms a successful transaction.',
            'Keys are shown once on the confirmation page and sent to the email address supplied at checkout. Keep your key safe.',
            'Activation binds the key to a device fingerprint. You can review and manage activations with support.',
            'If you replace hardware, contact support to move an activation where reasonable proof of ownership is provided.',
            'We may suspend or revoke a licence where we reasonably believe these terms have been breached, subject to the refund policy.'
          ]
        }
      ]
    },
    {
      id: 'pricing',
      heading: '5. Pricing and taxes',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Prices are displayed in US dollars. The amount shown at checkout is the amount charged. Depending on your location, your bank or the payment provider may apply currency conversion or additional fees, which we do not control.'
        },
        {
          kind: 'paragraph',
          text:
            'We may change prices for future purchases. A completed purchase is not affected by later price changes.'
        }
      ]
    },
    {
      id: 'refunds',
      heading: '6. Refunds',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Refunds are governed by our Refund Policy, which forms part of these terms. In short: a refund is available within 14 days of purchase provided the licence has not been activated on more than one device.'
        }
      ]
    },
    {
      id: 'availability',
      heading: '7. Availability and updates',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'We aim to keep the licence service available, but we do not guarantee uninterrupted access. Planned maintenance, provider outages or events outside our control may interrupt activation or verification.'
        },
        {
          kind: 'paragraph',
          text:
            'The desktop application caches a short-lived entitlement so you can continue working during brief interruptions. Catalogue content is updated periodically and may change as reference material is revised or retired.'
        }
      ]
    },
    {
      id: 'ip',
      heading: '8. Intellectual property',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'The application, its interface, the curated reference database and all associated documentation remain our property or that of our licensors. These terms grant a licence to use the material, not ownership of it.'
        },
        {
          kind: 'paragraph',
          text:
            'You retain ownership of any measurement notes or diagnostic records you create yourself. Where you voluntarily contribute a baseline for inclusion, you grant us a licence to review, normalise and publish it in the reference library.'
        }
      ]
    },
    {
      id: 'warranty',
      heading: '9. Warranty and limitation of liability',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'The service is provided on an "as is" and "as available" basis. Reference measurements are captured from healthy boards and reviewed before publication, but real hardware varies by revision, batch and condition. Always verify readings against the specific board in front of you.'
        },
        {
          kind: 'paragraph',
          text:
            'To the maximum extent permitted by law, we are not liable for indirect, incidental or consequential losses, including lost profit, lost data, or damage to hardware arising from repair decisions. Our total liability for any claim is limited to the amount you paid for the licence in the preceding twelve months.'
        },
        {
          kind: 'paragraph',
          text:
            'Nothing in these terms excludes liability that cannot lawfully be excluded, including for death or personal injury caused by negligence, or for fraud.'
        }
      ]
    },
    {
      id: 'termination',
      heading: '10. Termination',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'You may stop using the service at any time. We may terminate or suspend your licence if you materially breach these terms, if payment is reversed, or if we are required to by law. On termination, the rights granted to you end and you must stop using the application.'
        }
      ]
    },
    {
      id: 'governing-law',
      heading: '11. Governing law and disputes',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'These terms are governed by the laws of the jurisdiction in which the operating entity is registered, without regard to conflict-of-law rules. Before starting formal proceedings, both parties agree to attempt to resolve the dispute in good faith through the support address listed on this site.'
        }
      ]
    },
    {
      id: 'changes',
      heading: '12. Changes to these terms',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'We may update these terms for future purchases and future versions of the application. The version in force when you purchased continues to govern that purchase, except where a change is required by law.'
        }
      ]
    },
    {
      id: 'contact',
      heading: '13. Contact',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Questions about these terms should be sent to the support address published in the footer of this site. Include your order reference so we can respond accurately.'
        }
      ]
    }
  ]
};
