/**
 * Privacy Policy content.
 *
 * Written to describe only the data the system actually handles: checkout
 * email and name, order records, licence hashes, and device activation
 * fingerprints. Payment card data is never received by this application.
 */

import type { LegalDocument } from './types';

export const privacyPolicy: LegalDocument = {
  title: 'Privacy Policy',
  description:
    'How Schematics Board collects, uses, stores and protects personal data for accounts, purchases and desktop licence activation.',
  summary:
    'We collect the minimum needed to sell a licence and keep it working: your email, order details, and a hashed fingerprint of each activated device. We never receive or store your card number.',
  lastUpdated: '4 December 2025',
  sections: [
    {
      id: 'scope',
      heading: '1. Scope of this policy',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'This policy explains how Schematics Board ("we", "us") handles personal data when you visit this website, purchase a licence, or activate the desktop application. It applies to the website and the licence service that the application contacts.'
        },
        {
          kind: 'paragraph',
          text:
            'It does not cover third-party payment pages, which are governed by the payment provider\'s own privacy policy, or any reference material you create yourself.'
        }
      ]
    },
    {
      id: 'data-we-collect',
      heading: '2. Data we collect',
      blocks: [
        {
          kind: 'paragraph',
          text: 'We limit collection to what is required to operate a licensed product.'
        },
        {
          kind: 'list',
          items: [
            'Account and order data: email address, optional name, country, order reference, plan purchased, amount and currency, and payment status.',
            'Licence data: a cryptographic hash of your licence key, the last four characters for support identification, plan type, issue and expiry dates, and status.',
            'Activation data: a one-way fingerprint of each device identifier supplied by the desktop application, an optional device label you choose, the platform name, and activation timestamps.',
            'Technical data: hashed IP address and request metadata retained briefly for rate limiting and abuse prevention.',
            'Support correspondence: the content of messages you send us.'
          ]
        },
        {
          kind: 'callout',
          title: 'What we never collect',
          text:
            'We never receive or store full card numbers, card security codes or bank credentials. Payment details are entered directly on the payment provider\'s hosted page.'
        }
      ]
    },
    {
      id: 'how-we-use-data',
      heading: '3. How we use data',
      blocks: [
        {
          kind: 'list',
          items: [
            'To process your order, issue a licence key and deliver it to you.',
            'To validate licence keys, enforce plan expiry and manage device activations.',
            'To provide support, investigate activation problems and handle refunds.',
            'To detect fraud, abusive automation and attempts to circumvent licence limits.',
            'To meet accounting, tax and legal record-keeping obligations.'
          ]
        },
        {
          kind: 'paragraph',
          text:
            'We do not sell personal data, and we do not use your data for third-party advertising or profiling.'
        }
      ]
    },
    {
      id: 'legal-bases',
      heading: '4. Legal bases for processing',
      blocks: [
        {
          kind: 'list',
          items: [
            'Contract: processing an order, issuing a licence, and providing activation services you requested.',
            'Legitimate interests: securing the service, preventing licence abuse and improving reliability.',
            'Legal obligation: retaining transaction records where tax or accounting law requires it.',
            'Consent: where we ask before sending optional product update emails, which you can withdraw at any time.'
          ]
        }
      ]
    },
    {
      id: 'retention',
      heading: '5. Retention periods',
      blocks: [
        {
          kind: 'list',
          items: [
            'Order and licence records: retained for the life of the licence plus the period required by tax and accounting rules.',
            'Activation records: retained while the licence is active, and for a reasonable period afterwards for support and dispute resolution.',
            'Rate-limiting metadata: kept in memory for minutes, not archived.',
            'Support messages: retained for up to three years from the last interaction.'
          ]
        }
      ]
    },
    {
      id: 'sharing',
      heading: '6. Sharing with processors',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'We share data only with processors necessary to run the service, each bound by a data processing agreement:'
        },
        {
          kind: 'list',
          items: [
            'The payment gateway, which processes your payment and reports transaction status back to us.',
            'Our hosting and database provider, which stores order and licence records.',
            'Our transactional email provider, which delivers order confirmations and licence keys.'
          ]
        },
        {
          kind: 'paragraph',
          text:
            'We may disclose data where required by law, or to establish or defend legal claims.'
        }
      ]
    },
    {
      id: 'security',
      heading: '7. How we protect data',
      blocks: [
        {
          kind: 'list',
          items: [
            'Licence keys are stored as peppered SHA-256 hashes for lookup and AES-256-GCM ciphertext for one-time delivery — never as plaintext.',
            'Device and IP identifiers are stored as one-way fingerprints.',
            'All traffic is served over HTTPS with strict transport security enabled.',
            'API responses are marked non-cacheable, and secrets are kept server-side only.',
            'Access to production systems is restricted and logged.'
          ]
        }
      ]
    },
    {
      id: 'your-rights',
      heading: '8. Your rights',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Depending on your jurisdiction you may request access to your data, correction of inaccuracies, deletion, restriction of processing, portability, or object to processing based on legitimate interests.'
        },
        {
          kind: 'paragraph',
          text:
            'To exercise a right, contact us using the address on this page. We respond within the period required by applicable law. You also have the right to complain to your local data protection authority.'
        },
        {
          kind: 'callout',
          title: 'Deletion and active licences',
          text:
            'Deleting order data may make it impossible to recover or verify an active licence. Where retention is legally required, we will explain what must be kept and for how long.'
        }
      ]
    },
    {
      id: 'cookies',
      heading: '9. Cookies and local storage',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'The public website uses no advertising or analytics cookies. Cookies may be set by the payment provider during checkout on their own domain. The desktop application stores your licence state locally so it can start offline.'
        }
      ]
    },
    {
      id: 'children',
      heading: '10. Children',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'The service is intended for professional use and is not directed at children. We do not knowingly collect data from anyone under 16.'
        }
      ]
    },
    {
      id: 'changes',
      heading: '11. Changes to this policy',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'We may update this policy as the product changes. Material changes are announced on this page with a revised date, and where required we will notify licence holders by email.'
        }
      ]
    },
    {
      id: 'contact',
      heading: '12. Contact',
      blocks: [
        {
          kind: 'paragraph',
          text:
            'Privacy questions and rights requests can be sent to the support address listed in the footer of this site. Include your order reference where relevant so we can locate your records.'
        }
      ]
    }
  ]
};
