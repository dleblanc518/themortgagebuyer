// What the site is expected to contain. Update this file when you change the
// site on purpose.

const PAGES = [
  'about-the-mortgage-buyer.html',
  'create-a-mortgage-note.html',
  'index.html',
  'mortgage-buyer-testimonials.html',
  'mortgage-note-market-value.html',
  'mortgage-note-offer-submission.html',
  'mortgage-note-offer.html',
  'mortgage-note-sale-steps.html',
  'mortgage-sale-guarantee.html',
  'note-sale-benefits.html',
  'note-sale-options.html',
  'owner-mortgage-financing.html',
  'protect-mortgage-investment.html',
  'receive-top-dollar.html',
];

const NAV_LINKS = [
  '/',
  'mortgage-note-offer.html',
  'mortgage-sale-guarantee.html',
  'note-sale-options.html',
  'mortgage-note-sale-steps.html',
  'mortgage-note-market-value.html',
  'receive-top-dollar.html',
  'note-sale-benefits.html',
  'protect-mortgage-investment.html',
  'owner-mortgage-financing.html',
  'create-a-mortgage-note.html',
  'about-the-mortgage-buyer.html',
  'mortgage-buyer-testimonials.html',
];

// The one Google tag every page carries, placed right after <head>.
const GOOGLE_TAG_ID = 'G-7NEJ5CEYJB';

const PHONE_LINK = 'tel:+18449999878';
const PHONE_TEXT = '844-999-9878';
const EMAIL = 'hcooper@fairpoint.net';

const ORIGIN = 'https://themortgagebuyer.com/';

// Hand-written redirect stub, kept as a file in the project.
const REDIRECT_STUB_PAGE = 'best-price-policy.html';

const GOOGLE_VERIFICATION_FILE = 'googlef2e36e3bf67bf222.html';

// Must match the Google Business listing exactly.
const ADDRESS = '1 Kain Terrace, Ballston Lake, NY 12019';
const OLD_LOCATIONS = /Clifton Park|Hillsdale|PO Box|Terrance/i;

// Pages deliberately left out of the sitemap.
const NOINDEX_PAGES = ['mortgage-note-offer-submission.html'];
const CANONICAL_ELSEWHERE = {};

// Where each top menu heading links.
const MENU_HEADINGS = [
  'note-sale-options.html',
  'mortgage-note-market-value.html',
  'note-sale-benefits.html',
  'owner-mortgage-financing.html',
  'about-the-mortgage-buyer.html'
];

// Links every footer must carry.
const FOOTER_LINKS = [
  '/',
  'mortgage-note-offer.html',
  'mortgage-sale-guarantee.html',
  'note-sale-options.html',
  'mortgage-note-sale-steps.html',
  'mortgage-note-market-value.html',
  'receive-top-dollar.html',
  'note-sale-benefits.html',
  'protect-mortgage-investment.html',
  'owner-mortgage-financing.html',
  'create-a-mortgage-note.html',
  'about-the-mortgage-buyer.html',
  'mortgage-buyer-testimonials.html',
];
const VERSE = 'Your word is a lamp to my feet and a light to my path.';

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'FinancialService',
  name: 'The Mortgage Buyer',
  url: 'https://themortgagebuyer.com/',
  telephone: '+1-844-999-9878',
  foundingDate: '1994',
  founder: { '@type': 'Person', name: 'John A. Avenia' },
  address: {
    '@type': 'PostalAddress',
    streetAddress: '1 Kain Terrace',
    addressLocality: 'Ballston Lake',
    addressRegion: 'NY',
    postalCode: '12019',
    addressCountry: 'US',
  },
  areaServed: 'US',
};

const FORM_ACTION = 'https://formspree.io/f/manpvgzp';

// [element id, submitted field name, required]
const FORM_FIELDS = [
  ['name', 'Name', true],
  ['address', 'Address', true],
  ['telephone', 'Telephone', true],
  ['email', 'Email', true],
  ['type', 'Type of Home', false],
  ['description', 'Description of Property', true],
  ['prop_add', 'Property Street Address', false],
  ['prop_cou', 'Property County', false],
  ['prop_occ', 'Property Occupancy', false],
  ['sale_date', 'Sale Date', false],
  ['sale_price', 'Sale Price', false],
  ['cashdown', 'Cash Down Payment', false],
  ['original_amt', 'Original Loan Amount', false],
  ['security_type', 'Security Instrument type', false],
  ['date_note', 'Date of Note', false],
  ['interest', 'Interest Rate', false],
  ['note_term', 'Note Term', false],
  ['payment', 'Note Payment', false],
  ['date_first', 'First Payment Date', false],
  ['date_last', 'Last Payment Received', false],
  ['balance', 'Current Note Balance', false],
  ['borrower', 'Borrower', false],
  ['current', 'Is Note Current', false],
  ['late', 'Number of Late Payments', false],
  ['balloon', 'Is there a Balloon Payment Due?', false],
  ['ball_due', 'Balloon Payment Due date', false],
  ['ball_amt', 'ball_amt', false],
  ['credit_score', 'Credit Card Score', false],
  ['insurance', 'Title Insurance', false],
  ['comments', 'Additional Comments', false],
  ['send', 'send', false],
];

module.exports = {
  MENU_HEADINGS, FOOTER_LINKS, VERSE, STRUCTURED_DATA,
  PAGES, NAV_LINKS, GOOGLE_TAG_ID, PHONE_LINK, PHONE_TEXT, EMAIL, ORIGIN, NOINDEX_PAGES,
  CANONICAL_ELSEWHERE, REDIRECT_STUB_PAGE, GOOGLE_VERIFICATION_FILE, ADDRESS, OLD_LOCATIONS, FORM_ACTION, FORM_FIELDS,
};
