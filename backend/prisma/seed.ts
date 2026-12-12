import 'dotenv/config';
import { Prisma, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19, minute = 30): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

const seedEvents = [
  {
    eventCode: 'VYBE-MUS-101',
    name: 'Nocturne Spatial Audio Live: Solis & Kairo',
    venue: 'NSCI Dome, Worli, Mumbai',
    category: 'Music',
    description:
      'An intimate 360-degree spatial sound and architectural light residency featuring analog modular synthesizers, live strings, and synchronized laser choreography.',
    eventDateTime: daysFromNow(6, 20, 0),
    ticketPrice: '89.00',
    totalSeats: 250,
    availableSeats: 64,
    imageUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-MUS-102',
    name: 'Velvet Jazz & Midnight Brass Sessions',
    venue: 'Royal Opera House, Mumbai',
    category: 'Music',
    description:
      'A black-tie acoustic evening pairing contemporary jazz quartets with classic horn arrangements inside one of the finest historic theatres.',
    eventDateTime: daysFromNow(12, 19, 30),
    ticketPrice: '65.00',
    totalSeats: 180,
    availableSeats: 142,
    imageUrl:
      'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-MUS-103',
    name: 'Subterranean Pulse: Berlin Techno Showcase',
    venue: 'Warehouse 19, Indiranagar, Bengaluru',
    category: 'Music',
    description:
      'Six hours of relentless warehouse electronics curated by underground selectors, powered by custom Funktion-One stacks and minimalist monochrome visuals.',
    eventDateTime: daysFromNow(18, 22, 0),
    ticketPrice: '54.00',
    totalSeats: 320,
    availableSeats: 210,
    imageUrl:
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-TECH-201',
    name: 'Systems & Craft: AI Engineering Summit 2027',
    venue: 'Jio World Convention Centre, Mumbai',
    category: 'Technology',
    description:
      'Deep technical keynotes on distributed inference, agentic workflows, real-time streaming protocols, and resilient cloud architecture led by principal engineers.',
    eventDateTime: daysFromNow(9, 9, 30),
    ticketPrice: '199.00',
    totalSeats: 400,
    availableSeats: 185,
    imageUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-TECH-202',
    name: 'Zero Latency: Frontend & Design Systems Lab',
    venue: 'HICC Novotel, Hyderabad',
    category: 'Technology',
    description:
      'Hands-on workshops covering WebGL shaders, motion choreography, design tokens, and high-throughput TypeScript interfaces.',
    eventDateTime: daysFromNow(21, 10, 0),
    ticketPrice: '129.00',
    totalSeats: 150,
    availableSeats: 92,
    imageUrl:
      'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-TECH-203',
    name: 'Open Hardware & Robotics Builders Night',
    venue: 'T-Hub Phase 2, Hyderabad',
    category: 'Technology',
    description:
      'Live robotics demos, embedded firmware lightning talks, and autonomous drone telemetry showcases.',
    eventDateTime: daysFromNow(27, 18, 0),
    ticketPrice: '39.00',
    totalSeats: 120,
    availableSeats: 78,
    imageUrl:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-SPT-301',
    name: 'Premier Night Cricket: Floodlight Derby',
    venue: 'M. Chinnaswamy Stadium, Bengaluru',
    category: 'Sports',
    description:
      'High-stakes T20 rivalry under full stadium floodlights with hospitality lounge access and trackside atmosphere.',
    eventDateTime: daysFromNow(8, 19, 0),
    ticketPrice: '75.00',
    totalSeats: 500,
    availableSeats: 120,
    imageUrl:
      'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-SPT-302',
    name: 'Championship Cage & Precision Boxing Finals',
    venue: 'Indira Gandhi Arena, New Delhi',
    category: 'Sports',
    description:
      'Five championship bouts featuring top national and international contenders under dramatic ringside lighting.',
    eventDateTime: daysFromNow(16, 20, 0),
    ticketPrice: '110.00',
    totalSeats: 300,
    availableSeats: 205,
    imageUrl:
      'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-SPT-303',
    name: 'Twilight Coastal Half-Marathon & Track Gala',
    venue: 'Marine Drive Promenade, Mumbai',
    category: 'Sports',
    description:
      'Chipped twilight run along the Arabian Sea coastline followed by recovery lounges and live ambient sets.',
    eventDateTime: daysFromNow(30, 17, 30),
    ticketPrice: '35.00',
    totalSeats: 600,
    availableSeats: 440,
    imageUrl:
      'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-THR-401',
    name: 'The Glass Meridian: Contemporary Stage Drama',
    venue: 'Prithvi Theatre, Juhu, Mumbai',
    category: 'Theatre',
    description:
      'Critically acclaimed ensemble drama exploring memory, architecture, and human connection in a stark minimalist set.',
    eventDateTime: daysFromNow(5, 20, 0),
    ticketPrice: '48.00',
    totalSeats: 140,
    availableSeats: 24,
    imageUrl:
      'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-THR-402',
    name: 'Shadow & Tempo: Modern Dance Theatre',
    venue: 'Kamani Auditorium, New Delhi',
    category: 'Theatre',
    description:
      'An evocative fusion of contemporary choreography, live percussion, and sculptural chiaroscuro stage lighting.',
    eventDateTime: daysFromNow(19, 19, 0),
    ticketPrice: '60.00',
    totalSeats: 220,
    availableSeats: 165,
    imageUrl:
      'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-CNF-501',
    name: 'Founders & Product Craft Forum',
    venue: 'ITC Grand Chola, Chennai',
    category: 'Conferences',
    description:
      'Closed-door fireside conversations with category-defining founders, design directors, and seed investors.',
    eventDateTime: daysFromNow(14, 9, 0),
    ticketPrice: '249.00',
    totalSeats: 200,
    availableSeats: 88,
    imageUrl:
      'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-CNF-502',
    name: 'Sustainable Cities & Architecture Symposium',
    venue: 'India Habitat Centre, New Delhi',
    category: 'Conferences',
    description:
      'Urban planners, climate technologists, and civic architects present next-decade resilient city blueprints.',
    eventDateTime: daysFromNow(25, 10, 0),
    ticketPrice: '140.00',
    totalSeats: 180,
    availableSeats: 130,
    imageUrl:
      'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-ART-601',
    name: 'Chiaroscuro: Digital Light & Sculpture Biennial',
    venue: 'Jehangir Art Gallery & Annex, Mumbai',
    category: 'Art and Culture',
    description:
      'After-hours private gallery viewing featuring projection mapping, kinetic bronze installations, and curated soundscapes.',
    eventDateTime: daysFromNow(7, 18, 30),
    ticketPrice: '42.00',
    totalSeats: 160,
    availableSeats: 55,
    imageUrl:
      'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-ART-602',
    name: 'Analog Film & Vinyl Listening Archive',
    venue: 'G5A Foundation, Mahalaxmi, Mumbai',
    category: 'Art and Culture',
    description:
      'Rare 35mm independent cinema screening followed by a curated deep-listening vinyl session and director Q&A.',
    eventDateTime: daysFromNow(23, 19, 0),
    ticketPrice: '32.00',
    totalSeats: 90,
    availableSeats: 48,
    imageUrl:
      'https://images.unsplash.com/photo-1536924940846-227afb31e2a5?auto=format&fit=crop&w=1400&q=80',
  },
  {
    eventCode: 'VYBE-MUS-104',
    name: 'Symphony in Monochrome: Rooftop Strings',
    venue: 'The Oberoi Sky Terrace, Bengaluru',
    category: 'Music',
    description:
      'Limited-capacity sunset chamber orchestra performing modern classical works overlooking the city skyline.',
    eventDateTime: daysFromNow(3, 18, 30),
    ticketPrice: '95.00',
    totalSeats: 80,
    availableSeats: 9,
    imageUrl:
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1400&q=80',
  },
];

async function seed() {
  console.info('Seeding VYBE PostgreSQL database...');

  const adminPasswordHash = await bcrypt.hash('VybeAdmin2026!', 10);
  const userPasswordHash = await bcrypt.hash('VybeUser2026!', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@vybe.com' },
    update: {
      name: 'VYBE Curator Admin',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      status: 'ACTIVE',
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
    create: {
      name: 'VYBE Curator Admin',
      email: 'admin@vybe.com',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      status: 'ACTIVE',
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: 'user@vybe.com' },
    update: {
      name: 'Riya Kapoor',
      passwordHash: userPasswordHash,
      role: Role.USER,
      status: 'ACTIVE',
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
    create: {
      name: 'Riya Kapoor',
      email: 'user@vybe.com',
      passwordHash: userPasswordHash,
      role: Role.USER,
      status: 'ACTIVE',
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });

  const seededEvents = [];
  for (const ev of seedEvents) {
    const upserted = await prisma.event.upsert({
      where: { eventCode: ev.eventCode },
      update: {
        name: ev.name,
        venue: ev.venue,
        category: ev.category,
        description: ev.description,
        eventDateTime: ev.eventDateTime,
        ticketPrice: new Prisma.Decimal(ev.ticketPrice),
        totalSeats: ev.totalSeats,
        availableSeats: ev.availableSeats,
        imageUrl: ev.imageUrl,
      },
      create: {
        eventCode: ev.eventCode,
        name: ev.name,
        venue: ev.venue,
        category: ev.category,
        description: ev.description,
        eventDateTime: ev.eventDateTime,
        ticketPrice: new Prisma.Decimal(ev.ticketPrice),
        totalSeats: ev.totalSeats,
        availableSeats: ev.availableSeats,
        imageUrl: ev.imageUrl,
      },
    });
    seededEvents.push(upserted);
  }

  const existingBookings = await prisma.booking.count();
  if (existingBookings === 0 && seededEvents.length >= 2) {
    const firstEvent = seededEvents[0];
    const secondEvent = seededEvents[3];
    await prisma.booking.create({
      data: {
        userId: demoUser.id,
        eventId: firstEvent.id,
        tickets: 2,
        totalPrice: new Prisma.Decimal(firstEvent.ticketPrice).mul(2),
        status: 'CONFIRMED',
      },
    });
    await prisma.booking.create({
      data: {
        userId: demoUser.id,
        eventId: secondEvent.id,
        tickets: 1,
        totalPrice: new Prisma.Decimal(secondEvent.ticketPrice).mul(1),
        status: 'CONFIRMED',
      },
    });
  }

  console.info('Seed complete!');
  console.info('Development-only accounts:');
  console.info(`  Admin: ${adminUser.email} / VybeAdmin2026!`);
  console.info(`  User:  ${demoUser.email} / VybeUser2026!`);
  console.info(`  Seeded ${seededEvents.length} upcoming events.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
