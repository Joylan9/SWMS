// Demo content for a fresh database: a few weeks of pickup history for the demo customer, five neighbours
// with pickups in every stage (so the admin dashboard and collector app have real things to show),
// payments, rewards, complaints and notifications. Everything is dated relative to "now".
import crypto from 'crypto';
import { INITIAL_PRICING_RULES, INITIAL_WASTE_TYPES } from './seed-data';
import type {
  Address,
  BagSize,
  Complaint,
  CustomerProfile,
  DoorstepOtp,
  ExchangeListing,
  Notification,
  Payment,
  Pickup,
  PickupStatus,
  RewardLedger,
  RewardRedemption,
  User,
} from './types';

const DAY = 24 * 60 * 60 * 1000;
const at = (days: number, hour = 9) => {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  return new Date(d.getTime() + days * DAY).toISOString();
};

export const hashPin = (pin: string) => crypto.createHash('sha256').update(pin).digest('hex');

const COLLECTOR_NAMES: Record<string, string> = {
  col_rajesh: 'Rajesh Shetty',
  col_farhan: 'Farhan Ahmed',
  col_ganesh: 'Ganesh Poojary',
};

const FLOW: PickupStatus[] = ['REQUESTED', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'COLLECTED', 'VERIFIED', 'COMPLETED'];
const NOTE: Partial<Record<PickupStatus, string>> = {
  REQUESTED: 'Scheduled by customer',
  ASSIGNED: 'Assigned to a collector',
  ACCEPTED: 'Collector confirmed the slot',
  EN_ROUTE: 'Collector is on the way',
  ARRIVED: 'Collector reached the address',
  COLLECTED: 'Waste inspected and weighed',
  VERIFIED: 'Doorstep PIN verified',
  COMPLETED: 'Pickup closed and points credited',
  CANCELLED: 'Cancelled by the customer',
  MISSED: 'Nobody was available at the address',
};

interface Person {
  id: string;
  name: string;
  email: string;
  color: string;
  category: string;
  address: Address;
}

interface Spec {
  id: string;
  person: Person;
  collectorId?: string;
  status: PickupStatus;
  day: number; // negative = in the past
  slot: string;
  bags: Array<[wasteTypeId: string, size: BagSize, count: number]>;
  payNow?: boolean;
  pin?: string;
}

function build(spec: Spec) {
  const items = spec.bags.map(([wasteTypeId, bagSize, numberOfBags], i) => {
    const unitPriceMinor = INITIAL_PRICING_RULES.find((r) => r.wasteTypeId === wasteTypeId && r.bagSize === bagSize)!.priceMinor;
    return { id: `${spec.id}_i${i}`, pickupId: spec.id, wasteTypeId, bagSize, numberOfBags, unitPriceMinor, lineTotalMinor: unitPriceMinor * numberOfBags };
  });
  const totalMinor = items.reduce((sum, i) => sum + i.lineTotalMinor, 0);
  const date = at(spec.day);
  const completed = spec.status === 'COMPLETED';

  const path: PickupStatus[] =
    spec.status === 'CANCELLED' ? ['REQUESTED', 'CANCELLED']
    : spec.status === 'MISSED' ? ['REQUESTED', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'MISSED']
    : FLOW.slice(0, FLOW.indexOf(spec.status) + 1);
  const who = spec.collectorId ? COLLECTOR_NAMES[spec.collectorId] : undefined;
  const history = path.map((status, n) => ({
    id: `${spec.id}_h${n}`,
    pickupId: spec.id,
    status,
    notes: status === 'ASSIGNED' && who ? `Assigned to ${who}` : NOTE[status] ?? '',
    createdAt: at(spec.day, 8 + Math.min(n, 6)),
  }));

  const pickup: Pickup = {
    id: spec.id,
    customerId: spec.person.id,
    collectorId: spec.collectorId ?? null,
    status: spec.status,
    scheduledDate: date.split('T')[0],
    scheduledSlot: spec.slot,
    totalAmountMinor: totalMinor,
    paymentStatus: completed ? 'SUCCESS' : 'PENDING',
    paymentMode: spec.payNow ? 'PAY_NOW' : 'PAY_LATER',
    pricingSnapshot: {
      totalMinor,
      items: items.map((i) => ({
        wasteTypeId: i.wasteTypeId,
        wasteTypeName: INITIAL_WASTE_TYPES.find((w) => w.id === i.wasteTypeId)!.name,
        bagSize: i.bagSize,
        numberOfBags: i.numberOfBags,
        unitPriceMinor: i.unitPriceMinor,
        lineTotalMinor: i.lineTotalMinor,
      })),
    },
    addressId: spec.person.address.id,
    addressSnapshot: {
      label: spec.person.address.label,
      line1: spec.person.address.line1,
      formatted: spec.person.address.formatted,
      lat: spec.person.address.lat,
      lng: spec.person.address.lng,
    },
    items,
    history,
    createdAt: at(spec.day - 1, 18),
    updatedAt: history[history.length - 1].createdAt,
  };

  const payment: Payment | undefined = completed && spec.payNow
    ? {
        id: `pmt_${spec.id}`,
        pickupId: spec.id,
        userId: spec.person.id,
        amountMinor: totalMinor,
        currency: 'INR',
        status: 'SUCCESS',
        provider: 'FAKE',
        providerOrderId: `order_demo_${spec.id}`,
        providerPaymentId: `pay_demo_${spec.id}`,
        createdAt: history[history.length - 1].createdAt,
        updatedAt: history[history.length - 1].createdAt,
      }
    : undefined;

  const points = Math.round((totalMinor / 100) * 0.75);
  const ledger: RewardLedger | undefined = completed
    ? {
        id: `rw_${spec.id}`,
        userId: spec.person.id,
        points,
        type: 'PICKUP_COMPLETED',
        description: `Completed pickup ${spec.id.replace(/^pk_/, '#')}`,
        createdAt: history[history.length - 1].createdAt,
      }
    : undefined;

  const otp: DoorstepOtp | undefined = spec.pin
    ? {
        id: `otp_${spec.id}`,
        pickupId: spec.id,
        codeHash: hashPin(spec.pin),
        rawCodeForDev: spec.pin,
        expiresAt: at(spec.day, 23),
        attempts: 0,
        createdAt: at(spec.day, 8),
      }
    : undefined;

  return { pickup, payment, ledger, otp };
}

const home = (id: string, line1: string, formatted: string, lat: number, lng: number): Address => ({
  id: `addr_${id}`,
  userId: id,
  label: 'Home',
  line1,
  formatted,
  landmark: '',
  instructions: '',
  lat,
  lng,
  isDefault: true,
  isDeleted: false,
  createdAt: at(-40),
});

const NEIGHBOURS: Person[] = [
  { id: 'user_priya', name: 'Priya Hegde', email: 'priya.hegde@example.com', color: '#8BC83F', category: 'Apartment', address: home('user_priya', 'B-204, Sea Breeze Residency', 'Bejai Main Road, Mangaluru, Karnataka 575004', 12.875, 74.848) },
  { id: 'user_vikram', name: 'Vikram Kamath', email: 'vikram.kamath@example.com', color: '#3E8E41', category: 'Individual House', address: home('user_vikram', 'House 14, Temple Road', 'Kadri Hills, Mangaluru, Karnataka 575002', 12.882, 74.854) },
  { id: 'user_suresh', name: 'Suresh Rao', email: 'suresh.rao@example.com', color: '#F5C518', category: 'Commercial', address: home('user_suresh', 'Rao Metal Works, Industrial Lane', 'Jeppu, Mangaluru, Karnataka 575001', 12.869, 74.861) },
  { id: 'user_anita', name: 'Anita D’Souza', email: 'anita.dsouza@example.com', color: '#3B82F6', category: 'Villa', address: home('user_anita', 'Villa 7, Lalbagh Gardens', 'Lalbagh, Mangaluru, Karnataka 575003', 12.8895, 74.845) },
  { id: 'user_kiran', name: 'Kiran Nayak', email: 'kiran.nayak@example.com', color: '#8B5CF6', category: 'Apartment', address: home('user_kiran', 'Flat 301, Nayak Heights', 'Kankanady, Mangaluru, Karnataka 575002', 12.894, 74.852) },
];
const [priya, vikram, suresh, anita, kiran] = NEIGHBOURS;

/** The demo customer's extra history. `person` mirrors the account created in createDefaultUser(). */
const demoAddress = {
  id: 'addr_home', userId: 'usr_demo_customer', label: 'Home', line1: 'Flat 402, Green Valley Apartments',
  formatted: 'Kadri Hills, Near Kadri Park, Mangaluru, Karnataka 575002', lat: 12.8732, lng: 74.8474, isDefault: true, isDeleted: false, createdAt: at(-40),
} satisfies Address;
const demo: Person = { id: 'usr_demo_customer', name: 'Akshay Kumar', email: 'demo@swms.local', color: '#3E8E41', category: 'Individual House', address: demoAddress };

const SPECS: Spec[] = [
  // Demo customer: six weeks of history, one cancelled, one coming up tomorrow
  { id: 'pk_demo_w6', person: demo, collectorId: 'col_rajesh', status: 'COMPLETED', day: -36, slot: '10:00 - 12:00', bags: [['wt_plastic', 'MEDIUM', 1], ['wt_paper', 'SMALL', 1]], payNow: true },
  { id: 'pk_demo_w5', person: demo, collectorId: 'col_farhan', status: 'COMPLETED', day: -29, slot: '08:00 - 10:00', bags: [['wt_organic', 'LARGE', 1]] },
  { id: 'pk_demo_w4', person: demo, collectorId: 'col_rajesh', status: 'COMPLETED', day: -22, slot: '14:00 - 16:00', bags: [['wt_glass', 'MEDIUM', 1], ['wt_plastic', 'SMALL', 1]], payNow: true },
  { id: 'pk_demo_w3', person: demo, collectorId: 'col_rajesh', status: 'COMPLETED', day: -15, slot: '10:00 - 12:00', bags: [['wt_ewaste', 'SMALL', 1]], payNow: true },
  { id: 'pk_demo_cx', person: demo, status: 'CANCELLED', day: -12, slot: '16:00 - 18:00', bags: [['wt_paper', 'MEDIUM', 1]] },
  { id: 'pk_demo_w1', person: demo, collectorId: 'col_ganesh', status: 'COMPLETED', day: -8, slot: '08:00 - 10:00', bags: [['wt_plastic', 'LARGE', 1], ['wt_paper', 'MEDIUM', 1]], payNow: true },
  { id: 'pk_demo_next', person: demo, collectorId: 'col_rajesh', status: 'ASSIGNED', day: 1, slot: '10:00 - 12:00', bags: [['wt_organic', 'MEDIUM', 1], ['wt_plastic', 'SMALL', 1]] },

  // Neighbours: every stage, spread across the three collectors
  { id: 'pk_priya_1', person: priya, collectorId: 'col_rajesh', status: 'COMPLETED', day: -30, slot: '10:00 - 12:00', bags: [['wt_plastic', 'MEDIUM', 1], ['wt_paper', 'MEDIUM', 1]] },
  { id: 'pk_priya_2', person: priya, collectorId: 'col_farhan', status: 'COMPLETED', day: -16, slot: '08:00 - 10:00', bags: [['wt_organic', 'LARGE', 1], ['wt_glass', 'SMALL', 1]], payNow: true },
  { id: 'pk_priya_3', person: priya, collectorId: 'col_rajesh', status: 'COMPLETED', day: -6, slot: '14:00 - 16:00', bags: [['wt_ewaste', 'SMALL', 1]] },
  { id: 'pk_priya_4', person: priya, collectorId: 'col_rajesh', status: 'ACCEPTED', day: 0, slot: '16:00 - 18:00', bags: [['wt_plastic', 'LARGE', 1], ['wt_paper', 'SMALL', 1]], pin: '7305' },

  { id: 'pk_vikram_1', person: vikram, collectorId: 'col_farhan', status: 'COMPLETED', day: -21, slot: '10:00 - 12:00', bags: [['wt_plastic', 'LARGE', 1]], payNow: true },
  { id: 'pk_vikram_2', person: vikram, collectorId: 'col_farhan', status: 'COMPLETED', day: -9, slot: '10:00 - 12:00', bags: [['wt_metal', 'MEDIUM', 1], ['wt_plastic', 'MEDIUM', 1]] },
  { id: 'pk_vikram_3', person: vikram, collectorId: 'col_farhan', status: 'ARRIVED', day: 0, slot: '10:00 - 12:00', bags: [['wt_paper', 'LARGE', 1]], pin: '1946' },

  { id: 'pk_suresh_1', person: suresh, collectorId: 'col_ganesh', status: 'COMPLETED', day: -14, slot: '08:00 - 10:00', bags: [['wt_metal', 'LARGE', 1]], payNow: true },
  { id: 'pk_suresh_2', person: suresh, collectorId: 'col_ganesh', status: 'COMPLETED', day: -4, slot: '08:00 - 10:00', bags: [['wt_metal', 'MEDIUM', 1], ['wt_glass', 'MEDIUM', 1]] },
  { id: 'pk_suresh_3', person: suresh, collectorId: 'col_ganesh', status: 'MISSED', day: -2, slot: '12:00 - 14:00', bags: [['wt_paper', 'SMALL', 1]] },
  { id: 'pk_suresh_4', person: suresh, collectorId: 'col_ganesh', status: 'ASSIGNED', day: 1, slot: '08:00 - 10:00', bags: [['wt_metal', 'LARGE', 1]] },

  { id: 'pk_anita_1', person: anita, collectorId: 'col_farhan', status: 'COMPLETED', day: -18, slot: '14:00 - 16:00', bags: [['wt_glass', 'LARGE', 1]], payNow: true },
  { id: 'pk_anita_2', person: anita, status: 'CANCELLED', day: -7, slot: '16:00 - 18:00', bags: [['wt_plastic', 'SMALL', 1]] },
  { id: 'pk_anita_3', person: anita, collectorId: 'col_farhan', status: 'EN_ROUTE', day: 0, slot: '14:00 - 16:00', bags: [['wt_glass', 'MEDIUM', 1], ['wt_organic', 'SMALL', 1]], pin: '5062' },

  { id: 'pk_kiran_1', person: kiran, collectorId: 'col_rajesh', status: 'COMPLETED', day: -11, slot: '10:00 - 12:00', bags: [['wt_ewaste', 'MEDIUM', 1]], payNow: true },
  { id: 'pk_kiran_2', person: kiran, collectorId: 'col_ganesh', status: 'COLLECTED', day: 0, slot: '08:00 - 10:00', bags: [['wt_ewaste', 'SMALL', 1]], pin: '3378' },
  { id: 'pk_kiran_3', person: kiran, status: 'REQUESTED', day: 1, slot: '12:00 - 14:00', bags: [['wt_ewaste', 'LARGE', 1], ['wt_plastic', 'SMALL', 1]] },
];

const note = (id: string, userId: string, title: string, body: string, type: Notification['type'], daysAgo: number, read = true, link?: string): Notification => ({
  id, userId, title, body, type, read, link, createdAt: at(-daysAgo, 12),
});

export function createDemoContent() {
  const built = SPECS.map(build);
  const pickups = built.map((b) => b.pickup);
  const payments = built.flatMap((b) => (b.payment ? [b.payment] : []));
  const doorstepOtps = built.flatMap((b) => (b.otp ? [b.otp] : []));

  const users: User[] = NEIGHBOURS.map((p) => ({ id: p.id, email: p.email, role: 'CUSTOMER', createdAt: at(-45), updatedAt: at(-1) }));
  const profiles: CustomerProfile[] = NEIGHBOURS.map((p) => ({
    id: `prof_${p.id}`,
    userId: p.id,
    name: p.name,
    email: p.email,
    avatarColor: p.color,
    avatarUrl: '',
    propertyCategory: p.category,
    reminderPreference: 'MORNING_8',
    onboardingCompletedAt: at(-44),
  }));
  const addresses: Address[] = NEIGHBOURS.map((p) => p.address);

  const ledger: RewardLedger[] = [
    ...NEIGHBOURS.map((p): RewardLedger => ({ id: `rw_welcome_${p.id}`, userId: p.id, points: 50, type: 'ONBOARDING_BONUS', description: 'Welcome bonus for joining SWMS', createdAt: at(-44) })),
    ...built.flatMap((b) => (b.ledger ? [b.ledger] : [])),
    // Two achievements the demo customer has earned with this history, and one reward already claimed
    { id: 'rw_demo_ach_kg', userId: demo.id, points: 50, type: 'ACHIEVEMENT_UNLOCK', description: 'Achievement unlocked: 10 KG Recycled Club', createdAt: at(-15) },
    { id: 'rw_demo_ach_5', userId: demo.id, points: 50, type: 'ACHIEVEMENT_UNLOCK', description: 'Achievement unlocked: Neighborhood Star', createdAt: at(-8) },
    { id: 'rw_demo_redeem', userId: demo.id, points: -75, type: 'REDEMPTION', description: 'Redeemed SWMS Cotton Recycled Tote Bag', createdAt: at(-5) },
  ];
  const redemptions: RewardRedemption[] = [
    { id: 'red_demo_tote', userId: demo.id, rewardId: 'rew_bag', voucherCode: 'ECO-DEMO-TOTE1', points: 75, createdAt: at(-5) },
  ];

  const notifications: Notification[] = [
    note('nt_demo_a', demo.id, 'Your pickup is booked', 'Rajesh Shetty will collect your waste tomorrow between 10:00 and 12:00.', 'PICKUP', 0, false, '/pickups'),
    note('nt_demo_b', demo.id, 'You claimed a reward', 'Your SWMS tote bag voucher ECO-DEMO-TOTE1 is ready to use.', 'REWARD', 5),
    note('nt_demo_c', demo.id, 'Achievement unlocked', 'You earned 50 points for the Neighborhood Star badge.', 'REWARD', 8),
    note('nt_demo_d', demo.id, 'Payment received', 'We received your online payment for pickup #pk_demo_w1. A receipt is in your profile.', 'PAYMENT', 8),
    note('nt_demo_e', demo.id, 'Pickup cancelled', 'Your pickup booked for 16:00 - 18:00 was cancelled as you asked.', 'PICKUP', 12),
    note('nt_priya', priya.id, 'Collector confirmed', 'Rajesh Shetty confirmed your 16:00 - 18:00 slot today.', 'PICKUP', 0, false),
    note('nt_suresh', suresh.id, 'We missed you', 'The collector could not reach anyone at the address, so the pickup was marked missed. Book a new slot any time.', 'PICKUP', 2, false),
    note('nt_kiran', kiran.id, 'Waste collected', 'Your e-waste was collected. Share the doorstep PIN with the collector to finish.', 'PICKUP', 0, false),
  ];

  const complaints: Complaint[] = [
    { id: 'cmp_demo_open', customerId: demo.id, pickupId: 'pk_demo_w1', category: 'Collector behaviour', description: 'The collector did not call before arriving. Please remind the team to phone first, as the gate is locked.', status: 'OPEN', attachments: [], createdAt: at(-1), updatedAt: at(-1) },
    { id: 'cmp_demo_review', customerId: demo.id, pickupId: 'pk_demo_w3', category: 'Points or payment', description: 'My e-waste pickup shows fewer points than the price suggested. Could you check the calculation?', status: 'IN_REVIEW', attachments: [], createdAt: at(-4), updatedAt: at(-3) },
    { id: 'cmp_suresh', customerId: suresh.id, pickupId: 'pk_suresh_3', category: 'Missed pickup', description: 'Nobody came in my slot but the app says I was not available. Someone was at the shop all morning.', status: 'OPEN', attachments: [], createdAt: at(-2), updatedAt: at(-2) },
    { id: 'cmp_anita', customerId: anita.id, pickupId: 'pk_anita_1', category: 'Waste collection issue', description: 'Two glass crates were left behind after the pickup.', status: 'RESOLVED', resolution: 'The collector returned the same day and took the remaining crates. Points for them were added to your wallet.', attachments: [], createdAt: at(-17), updatedAt: at(-16) },
  ];

  // More things to browse in the exchange: one from the demo customer and two more from neighbours
  const listings: ExchangeListing[] = [
    { id: 'ex_demo_1', sellerId: demo.id, sellerName: 'Akshay Kumar', sellerAvatarColor: '#3E8E41', title: 'Old Newspapers and Magazines (Bundled)', description: 'About a year of newspapers, tied in bundles of ten. Dry and clean. Pick up from Kadri Hills any evening.', material: 'Paper & Cardboard', quantityKg: 14, priceMinor: 9000, status: 'ACTIVE', lat: 12.8732, lng: 74.8474, city: 'Mangaluru', distanceKm: 0.4, createdAt: at(-3), updatedAt: at(-3) },
    { id: 'ex_demo_2', sellerId: priya.id, sellerName: priya.name, sellerAvatarColor: priya.color, title: 'Plastic Garden Pots (Assorted Sizes)', description: 'Eleven plastic pots, a few cracked at the rim. Good for reuse or recycling.', material: 'Plastic', quantityKg: 4.5, priceMinor: 6000, status: 'ACTIVE', lat: 12.875, lng: 74.848, city: 'Mangaluru', distanceKm: 1.2, createdAt: at(-2), updatedAt: at(-2) },
    { id: 'ex_demo_3', sellerId: vikram.id, sellerName: vikram.name, sellerAvatarColor: vikram.color, title: 'Copper Wire Offcuts', description: 'Clean stripped copper wire from a house rewiring job, roughly a shopping bag full.', material: 'Metal', quantityKg: 6, priceMinor: 120000, status: 'SOLD', lat: 12.882, lng: 74.854, city: 'Mangaluru', distanceKm: 2.1, createdAt: at(-12), updatedAt: at(-9) },
  ];

  return { users, profiles, addresses, pickups, payments, doorstepOtps, ledger, redemptions, notifications, complaints, listings };
}
