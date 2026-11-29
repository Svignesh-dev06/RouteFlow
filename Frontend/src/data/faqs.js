export const FAQS = [
  {
    id: 'book-shipment',
    category: 'Booking & pricing',
    q: 'How do I book a shipment on RouteFlow?',
    a: 'Create a Customer account and sign in. Open Book Shipment, enter your pickup and delivery details, compare available approved providers, then review and confirm your booking. RouteFlow will provide a tracking ID for the shipment.',
    keywords: ['book', 'booking', 'new shipment', 'place an order', 'create shipment'],
  },
  {
    id: 'provider-registration',
    category: 'Providers',
    q: 'How can a logistics company join RouteFlow as a Provider?',
    a: 'Choose Register as Provider from the site and submit the requested company and license information. A Platform Administrator reviews provider applications before provider operational tools are enabled.',
    keywords: ['provider', 'carrier', 'join', 'register', 'sign up', 'onboarding'],
  },
  {
    id: 'public-tracking',
    category: 'Tracking & delivery',
    q: 'Can anyone track a shipment without logging in?',
    a: 'Yes. Open Track Shipment and enter the shipment tracking ID to see its current status and available event history. Keep your tracking ID private if you do not want others to view that shipment information.',
    keywords: ['track', 'tracking', 'track without login', 'status', 'where is my shipment'],
  },
  {
    id: 'provider-verification',
    category: 'Providers',
    q: 'How is carrier quality maintained across the platform?',
    a: 'Logistics providers go through a Platform Administrator review before they can use provider operations. This approval step helps keep the RouteFlow provider network controlled.',
    keywords: ['verified', 'verification', 'quality', 'approved', 'safety', 'trust'],
  },
  {
    id: 'booking-details',
    category: 'Booking & pricing',
    q: 'What information should I have ready before booking?',
    a: 'Have the pickup and delivery addresses and your cargo details ready, including a clear description and the shipment weight. Enter accurate information so providers can assess the request.',
    keywords: ['information', 'details', 'weight', 'cargo', 'address', 'before booking'],
  },
  {
    id: 'shipment-estimate',
    category: 'Booking & pricing',
    q: 'How should I use the freight estimate?',
    a: 'Use the estimator as an initial guide. Before confirming a booking, review the provider and shipment total shown in the booking flow and make sure the shipment details are correct.',
    keywords: ['estimate', 'estimator', 'quote', 'price', 'cost', 'rate', 'freight'],
  },
  {
    id: 'cancel-shipment',
    category: 'Booking & pricing',
    q: 'Can I cancel a shipment booking?',
    a: 'Customers can cancel eligible bookings from the shipment details or shipment history in their portal. Cancellation is available only while the shipment is pending or accepted and has not reached pickup. If the option is unavailable, contact support.',
    keywords: ['cancel', 'cancellation', 'stop shipment', 'change booking'],
  },
  {
    id: 'find-tracking-id',
    category: 'Tracking & delivery',
    q: 'Where can I find my shipment tracking ID?',
    a: 'Sign in to your Customer portal and open your shipment list or shipment details. The tracking ID is also provided when a booking is created.',
    keywords: ['tracking id', 'tracking number', 'find id', 'waybill', 'shipment list'],
  },
  {
    id: 'tracking-not-updated',
    category: 'Tracking & delivery',
    q: 'What should I do if shipment tracking has not changed?',
    a: 'Refresh the tracking page and check the event history for the latest recorded update. If the shipment still appears out of date, contact RouteFlow support with the tracking ID. Do not share passwords or payment details.',
    keywords: ['tracking delay', 'not updated', 'stuck', 'late update', 'event history'],
  },
  {
    id: 'shipment-statuses',
    category: 'Tracking & delivery',
    q: 'What do shipment status updates mean?',
    a: 'Status updates show the shipment’s progress through its recorded milestones, such as a booking being created or accepted, pickup, transit, delivery, or cancellation. The event history provides any additional recorded details.',
    keywords: ['status', 'milestone', 'in transit', 'picked up', 'delivered', 'progress'],
  },
  {
    id: 'provider-review',
    category: 'Providers',
    q: 'Can a provider use the portal before its application is approved?',
    a: 'Provider operations are enabled after the application has been reviewed and approved by a Platform Administrator. Contact RouteFlow support if you need help with an application.',
    keywords: ['application pending', 'approval', 'review', 'provider portal', 'admin'],
  },
  {
    id: 'provider-fleet',
    category: 'Providers',
    q: 'Where can a provider manage vehicles and drivers?',
    a: 'After signing in to an approved Provider account, use the provider portal’s fleet tools to manage vehicles and drivers. Available actions depend on your account access.',
    keywords: ['fleet', 'vehicle', 'truck', 'driver', 'manage vehicles'],
  },
  {
    id: 'provider-requests',
    category: 'Providers',
    q: 'How do providers accept or decline shipment requests?',
    a: 'After provider approval, sign in and open Requests to review the pending queue. Accept a request from its row. Requests assigned directly to your organization can also be declined with a reason.',
    keywords: ['accept shipment request', 'incoming request', 'provider requests', 'pending queue', 'decline request', 'reject shipment'],
  },
  {
    id: 'provider-progress',
    category: 'Providers',
    q: 'How does a provider update delivery progress?',
    a: 'Open Assigned Shipments in the Provider portal, choose the shipment to manage, and update its status, location, notes, or driver, vehicle, and route assignment. The recorded milestones appear in shipment tracking.',
    keywords: ['update delivery status', 'update shipment status', 'delivery progress', 'assigned shipments', 'shipment milestone', 'driver assignment'],
  },
  {
    id: 'account-role',
    category: 'Accounts & support',
    q: 'Which account type should I choose when signing in?',
    a: 'Sign in with the account type you registered for: Customer, Logistics Provider, or Platform Admin. If you choose a different workspace, the account will not be able to access that role’s portal.',
    keywords: ['login', 'sign in', 'account', 'role', 'customer', 'admin', 'workspace'],
  },
  {
    id: 'contact-support',
    category: 'Accounts & support',
    q: 'How do I contact RouteFlow support?',
    a: 'Email support@routeflow.io with a short description of the issue. For shipment questions, include the tracking ID, but never send your password or payment credentials.',
    keywords: ['contact', 'support', 'help', 'email', 'talk to someone', 'human'],
  },
  {
    id: 'chat-assistant',
    category: 'Accounts & support',
    q: 'Can the support assistant access my account or shipment?',
    a: 'No. The support assistant matches your question against RouteFlow’s published help topics in your browser. It does not access account data, shipment records, or an external AI service. Use your portal or contact support for account-specific help.',
    keywords: ['chatbot', 'assistant', 'ai', 'privacy', 'account data', 'personal information'],
  },
];

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'can', 'do', 'for', 'how', 'i', 'in', 'is', 'it',
  'me', 'my', 'of', 'on', 'or', 'the', 'to', 'what', 'where', 'with', 'you',
]);

const getSearchTerms = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) || [])
  .filter((term) => term.length > 1 && !STOP_WORDS.has(term));

const containsPhrase = (text, phrase) => {
  const textTerms = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  const phraseTerms = phrase.toLowerCase().match(/[a-z0-9]+/g) || [];
  return phraseTerms.length > 0 && textTerms.some((_, index) => (
    phraseTerms.every((term, offset) => textTerms[index + offset] === term)
  ));
};

export function findFaqAnswer(message) {
  const query = message.trim().toLowerCase();
  const queryTerms = new Set(getSearchTerms(query));
  if (!queryTerms.size) return null;

  let bestMatch = null;
  let bestScore = 0;

  FAQS.forEach((faq) => {
    let score = 0;
    faq.keywords.forEach((keyword) => {
      if (containsPhrase(query, keyword)) score += 8 + getSearchTerms(keyword).length;
      getSearchTerms(keyword).forEach((term) => {
        if (queryTerms.has(term)) score += 1;
      });
    });
    getSearchTerms(faq.q).forEach((term) => {
      if (queryTerms.has(term)) score += 1;
    });

    if (score > bestScore) {
      bestMatch = faq;
      bestScore = score;
    }
  });

  return bestScore >= 8 ? bestMatch.a : null;
}

const GREETING_RESPONSE = 'Hi! I’m RouteFlow support. I can help customers with bookings and tracking, and providers with registration, shipment requests, and fleet tools. What would you like to know?';
const OUT_OF_SCOPE_RESPONSE = 'I can help only with RouteFlow website questions, such as customer bookings and tracking, provider registration and shipment requests, fleet tools, and account access. What would you like to know?';

export function getSupportReply(message) {
  const original = message.trim();
  const question = original
    .replace(/^(?:hi|hello|hey|howdy|good morning|good afternoon|good evening)\b[\s,!.?]*/i, '')
    .trim();

  if (!question || /^(?:how can you help(?: me)?|what can you do|how are you)(?: with routeflow)?[?.! ]*$/i.test(question)) {
    return GREETING_RESPONSE;
  }

  if (/^(?:thanks|thank you|thx|you are welcome|you're welcome)[.! ]*$/i.test(question)) {
    return 'You’re welcome! I’m here if you have another RouteFlow question.';
  }

  const normalized = question.toLowerCase();
  const routeFlowTerms = [
    'routeflow', 'shipment', 'shipments', 'freight', 'parcel', 'package',
    'provider', 'carrier', 'logistics', 'booking', 'tracking id', 'tracking number',
    'waybill', 'cargo', 'fleet', 'vehicle', 'truck', 'driver', 'pickup',
    'delivery', 'deliveries', 'customer', 'quote', 'estimate', 'route',
  ];
  const mentionsRouteFlowTopic = routeFlowTerms.some((term) => containsPhrase(normalized, term));
  const asksAboutAccount = /\b(?:login|log in|sign in|register|registration|password|account|portal)\b/i.test(normalized);
  const asksForSiteSupport = /\bcontact\s+(?:routeflow\s+)?support\b/i.test(normalized);
  const mentionsOtherService = /\b(?:gmail|google|outlook|yahoo|microsoft|facebook|instagram|whatsapp|bank)\b/i.test(normalized);

  if (
    !mentionsRouteFlowTopic &&
    !asksForSiteSupport &&
    (!asksAboutAccount || mentionsOtherService)
  ) {
    return OUT_OF_SCOPE_RESPONSE;
  }

  const asksForPersonalStatus = /\b(?:status|progress|tracking|track|where is|any update)\b/i.test(normalized);
  if (/\b(?:my|mine|our|me)\b/i.test(normalized) && asksForPersonalStatus) {
    if (/\b(?:provider|application|approval)\b/i.test(normalized)) {
      return 'I can’t view an individual provider application or approval status. Sign in to the Provider portal to check it, or contact support@routeflow.io for help.';
    }
    return 'I can’t access personal shipment or account records. Sign in to your Customer portal or use Track Shipment with your tracking ID to see the latest updates.';
  }

  return findFaqAnswer(question) || OUT_OF_SCOPE_RESPONSE;
}
