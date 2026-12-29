/** All copy and placeholder data live here, so a real clinic replaces one file. */
export type TreatmentId = 'cosmetic' | 'veneers' | 'implants' | 'whitening' | 'orthodontics' | 'smile-design';

export interface Treatment {
  id: TreatmentId;
  name: string;
  line: string;
  body: string;
  visits: string[];
  ask: string;
  image: { src: string; width: number; height: number; alt: string; widths: number[] };
}

const img = (src: string, width: number, height: number, alt: string, widths = [640, 1200]) => ({ src, width, height, alt, widths });

export const treatments: Treatment[] = [
  {
    id: 'cosmetic', name: 'Cosmetic Dentistry',
    line: 'Small, considered changes to shape, edge and proportion, planned around your face.',
    body: 'Cosmetic dentistry covers treatments chosen mainly for how a smile looks: reshaping an edge, closing a small gap, or bonding a chipped corner. Which one suits you depends on the condition of your teeth and gums, so it always starts with an examination.',
    visits: ['Photographs and a conversation about what you would like to change', 'An examination of teeth, gums and bite', 'A written plan with alternatives, including doing nothing'],
    ask: 'What could be changed without removing healthy tooth structure?',
    image: img('cosmetic', 1200, 960, 'Three porcelain front teeth standing on low stone blocks in hard side light'),
  },
  {
    id: 'veneers', name: 'Porcelain Veneers',
    line: 'Thin porcelain facings, shaped by hand and bonded to the front of the tooth.',
    body: 'A veneer is a thin layer of ceramic that covers the visible face of a tooth to change its colour, shape or length. Preparing for veneers can mean removing some enamel, which is not reversible, so the decision deserves time.',
    visits: ['A mock-up so you can judge the shape before anything is made', 'Preparation, impressions and temporary veneers', 'Try-in and bonding once you approve the final pieces'],
    ask: 'How much enamel would need to be removed in my case?',
    image: img('veneers', 1200, 1500, 'Five translucent porcelain veneers fanned above a champagne metal disc'),
  },
  {
    id: 'implants', name: 'Dental Implants',
    line: 'A replacement for a missing tooth, built in three parts: implant, connector and crown.',
    body: 'An implant is a small post placed in the jaw to support a crown, a bridge or a denture. Suitability depends on bone, gum health, medical history and habits such as smoking, and healing time varies from person to person.',
    visits: ['A scan and medical history to check suitability', 'Placement, followed by a healing period', 'Fitting the connector and the final crown'],
    ask: 'What are the alternatives if an implant is not suitable for me?',
    image: img('implants', 1200, 1333, 'A threaded champagne metal implant lying in front of a porcelain crown'),
  },
  {
    id: 'whitening', name: 'Teeth Whitening',
    line: 'A lighter shade, measured against a guide before and after.',
    body: 'Whitening lightens the natural colour of teeth with a peroxide-based gel, either in the clinic or at home in fitted trays. Crowns, veneers and fillings do not change colour, and temporary sensitivity is common.',
    visits: ['A check-up and a recorded starting shade', 'Whitening in the clinic or with trays at home', 'A review of the shade and any sensitivity'],
    ask: 'Will my existing fillings or crowns still match afterwards?',
    image: img('whitening', 2000, 1335, 'A dental shade guide with a row of sample teeth from light to dark', [640, 1200, 2000]),
  },
  {
    id: 'orthodontics', name: 'Orthodontics',
    line: 'Clear aligners or fixed braces that move teeth gradually.',
    body: 'Orthodontic treatment straightens teeth and adjusts the bite with light, steady pressure. Clear aligners suit some cases and fixed braces suit others. Retainers are usually needed afterwards to hold the result.',
    visits: ['A digital scan and bite assessment', 'Regular progress checks while the teeth move', 'Retainers and follow-up once movement is complete'],
    ask: 'How long would I need to wear a retainer?',
    image: img('orthodontics', 1200, 750, 'A clear aligner lifting away from an arch of porcelain teeth'),
  },
  {
    id: 'smile-design', name: 'Smile Design',
    line: 'One plan for the whole arch, drawn before any treatment begins.',
    body: 'Smile design is the planning stage that brings the other treatments together. Photographs, scans and a trial mock-up let you see and discuss a proposal while every option is still open.',
    visits: ['Photographs, video and a digital scan', 'A proposed design you can question and change', 'A sequenced plan, one treatment at a time'],
    ask: 'Can I see the design in my own mouth before I decide?',
    image: img('smile', 1200, 1200, 'A full arch of porcelain teeth seen from above on a dark surface'),
  },
];

export const treatmentById = (id: TreatmentId) => treatments.find((t) => t.id === id)!;

export const nav = [
  { label: 'Treatments', href: '#treatments' },
  { label: 'Our Approach', href: '#approach' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export const craft = [
  { title: 'It begins with a surface.', body: 'Every ridge and groove on a molar has a job. Reading them comes before changing them.' },
  { title: 'Then, what lies beneath.', body: 'A restoration is often more than its visible part. Here, a crown, a connector and an implant.' },
  { title: 'Each part meets the next.', body: 'The margin between two pieces is where patience shows. It is checked, adjusted and checked again.' },
  { title: 'And then it goes quiet.', body: 'When the parts come together, the work should stop drawing attention to itself.' },
];

export const approach = [
  { title: 'Consultation', body: 'You talk, we listen. We ask about your health, your habits and what you would like to be different.' },
  { title: 'Assessment', body: 'We examine teeth, gums and bite, and take photographs or scans where they are needed.' },
  { title: 'Personalized Treatment Plan', body: 'You receive the options in writing, with their limits, risks, stages and costs. You take it home and decide in your own time.' },
  { title: 'Continued Care', body: 'Reviews and hygiene visits are agreed with you, so small changes are noticed early.' },
];

export const gallery = [
  { id: 'align', label: 'Alignment', before: 'g-align-before', after: 'g-align-after', note: 'Crowded and rotated front teeth, then the same teeth set along one curve.' },
  { id: 'shape', label: 'Shape', before: 'g-shape-before', after: 'g-align-after', note: 'Short, worn edges with open gaps, then restored length and contact.' },
  { id: 'shade', label: 'Shade', before: 'g-shade-before', after: 'g-shade-after', note: 'The same model in a darker and a lighter ceramic shade.' },
] as const;

export const team = [
  { name: 'Dr. Elena Sample', role: 'Cosmetic dentistry', image: 'team-central', bio: 'Placeholder biography. Training, registration number and areas of practice will be added by the clinic.' },
  { name: 'Dr. Marcus Sample', role: 'Implant dentistry', image: 'team-implant', bio: 'Placeholder biography. Only verified qualifications supplied by the dentist should appear here.' },
  { name: 'Dr. Sofia Sample', role: 'Orthodontics', image: 'team-canine', bio: 'Placeholder biography. Languages spoken and clinic days can be listed alongside the portrait.' },
];

export const contact = [
  { label: 'Address', value: 'Street and city to be added' },
  { label: 'Telephone', value: 'Number to be added' },
  { label: 'Email', value: 'Address to be added' },
  { label: 'Hours', value: 'Opening hours to be added' },
];

/** Point these at the clinic's own profiles. Until then they open each network's home page. */
export const social = [
  { label: 'Instagram', href: 'https://www.instagram.com/' },
  { label: 'Facebook', href: 'https://www.facebook.com/' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
];
