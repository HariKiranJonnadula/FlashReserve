import { PrismaClient, SectionType, Role } from '@prisma/client';
import * as bcryptModule from 'bcryptjs';

const bcrypt = (bcryptModule as any).default || bcryptModule;
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting FlashReserve database seed...');

  // 1. Seed Demo Users
  const salt = await bcrypt.genSalt(10);
  const userPasswordHash = await bcrypt.hash('Password123!', salt);
  const adminPasswordHash = await bcrypt.hash('AdminPass123!', salt);

  const userA = await prisma.user.upsert({
    where: { email: 'user1@flashreserve.com' },
    update: {},
    create: {
      email: 'user1@flashreserve.com',
      passwordHash: userPasswordHash,
      fullName: 'Alex Rivera (User A)',
      role: Role.USER,
    },
  });

  const userB = await prisma.user.upsert({
    where: { email: 'user2@flashreserve.com' },
    update: {},
    create: {
      email: 'user2@flashreserve.com',
      passwordHash: userPasswordHash,
      fullName: 'Beatrice Chen (User B)',
      role: Role.USER,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@flashreserve.com' },
    update: {},
    create: {
      email: 'admin@flashreserve.com',
      passwordHash: adminPasswordHash,
      fullName: 'System Administrator',
      role: Role.ADMIN,
    },
  });

  console.log('✅ Demo users verified:', {
    userA: userA.email,
    userB: userB.email,
    admin: admin.email,
  });

  // Base dates
  const in30Days = new Date();
  in30Days.setDate(in30Days.getDate() + 30);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(21, 30, 0, 0);

  const thisWeekend = new Date();
  thisWeekend.setDate(thisWeekend.getDate() + 3);
  thisWeekend.setHours(20, 0, 0, 0);

  // =========================================================================
  // EVENT 1: CONCERT (Coldplay 600 Seats)
  // =========================================================================
  const concertEvent = await prisma.event.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: { category: 'CONCERT' },
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Coldplay: Music of the Spheres Flash Tour 2026',
      venue: 'National Grand Arena (Main Stage)',
      category: 'CONCERT',
      meta: {
        eventType: 'CONCERT',
        genre: 'Pop / Rock Stadium Tour',
        performer: 'Coldplay',
        highlights: ['Synchronized LED Wristbands', 'Direct Stage Line-of-Sight', 'Hi-Fi Surround Acoustics'],
      },
      eventDate: in30Days,
      totalSeats: 600,
      status: 'ACTIVE',
    },
  });
  console.log('✅ Concert event verified:', concertEvent.name);

  // Seed 600 Arena seats if not present
  const concertSeatsCount = await prisma.seat.count({ where: { eventId: concertEvent.id } });
  if (concertSeatsCount < 600) {
    const rowLabels: { row: string; section: SectionType; price: number }[] = [];
    ['A', 'B', 'C'].forEach((r) => rowLabels.push({ row: r, section: SectionType.VIP, price: 5000 }));
    ['D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach((r) =>
      rowLabels.push({ row: r, section: SectionType.PREMIUM, price: 3000 })
    );
    ['K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB', 'AC', 'AD'].forEach(
      (r) => rowLabels.push({ row: r, section: SectionType.GENERAL, price: 1500 })
    );

    const seatData = [];
    for (const { row, section, price } of rowLabels) {
      for (let num = 1; num <= 20; num++) {
        seatData.push({
          eventId: concertEvent.id,
          section: section,
          rowNumber: row,
          seatNumber: num,
          basePrice: price,
        });
      }
    }
    await prisma.seat.createMany({ data: seatData, skipDuplicates: true });
    console.log(`✅ Seeded ${seatData.length} concert arena seats!`);
  }

  // =========================================================================
  // EVENT 2: THEATRE (Broadway Musical 200 Seats)
  // =========================================================================
  const theatreEvent = await prisma.event.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: { category: 'THEATRE' },
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      name: 'The Phantom of the Opera: West End Gala Premiere',
      venue: 'Royal Majestic Opera Hall (Auditorium)',
      category: 'THEATRE',
      meta: {
        eventType: 'THEATRE',
        playwright: 'Andrew Lloyd Webber',
        acts: '2 Acts with 20min Intermission',
        dressCode: 'Black Tie / Evening Formal Recommended',
      },
      eventDate: in30Days,
      totalSeats: 200,
      status: 'ACTIVE',
    },
  });
  console.log('✅ Theatre event verified:', theatreEvent.name);

  const theatreSeatsCount = await prisma.seat.count({ where: { eventId: theatreEvent.id } });
  if (theatreSeatsCount < 200) {
    const rowLabels = [
      { row: 'BOX-A', section: SectionType.VIP, price: 4500 },
      { row: 'BOX-B', section: SectionType.VIP, price: 4500 },
      { row: 'ORCH-A', section: SectionType.PREMIUM, price: 3200 },
      { row: 'ORCH-B', section: SectionType.PREMIUM, price: 3200 },
      { row: 'ORCH-C', section: SectionType.PREMIUM, price: 3200 },
      { row: 'BALC-A', section: SectionType.GENERAL, price: 1800 },
      { row: 'BALC-B', section: SectionType.GENERAL, price: 1800 },
      { row: 'BALC-C', section: SectionType.GENERAL, price: 1800 },
      { row: 'BALC-D', section: SectionType.GENERAL, price: 1800 },
      { row: 'BALC-E', section: SectionType.GENERAL, price: 1800 },
    ];
    const theatreSeats = [];
    for (const { row, section, price } of rowLabels) {
      for (let num = 1; num <= 20; num++) {
        theatreSeats.push({
          eventId: theatreEvent.id,
          section,
          rowNumber: row,
          seatNumber: num,
          basePrice: price,
        });
      }
    }
    await prisma.seat.createMany({ data: theatreSeats, skipDuplicates: true });
    console.log(`✅ Seeded ${theatreSeats.length} theatre auditorium seats!`);
  }

  // =========================================================================
  // EVENT 3: BUS TRAVEL (Bangalore ➔ Hyderabad Volvo 9600 AC Sleeper 2+1)
  // =========================================================================
  const busEvent1 = await prisma.event.upsert({
    where: { id: '00000000-0000-0000-0000-000000000003' },
    update: {
      category: 'BUS',
      meta: {
        eventType: 'BUS',
        operator: 'Royal Express Travels',
        busType: 'Volvo B11R 9600 Multi-Axle AC Sleeper (2+1)',
        origin: 'Bangalore (Majestic / Electronic City)',
        destination: 'Hyderabad (Gachibowli / Ameerpet)',
        departureTime: '09:30 PM (Tomorrow)',
        arrivalTime: '06:30 AM (Next Day)',
        duration: '9h 00m Overnight',
        amenities: ['Personal Charging Ports', 'Warm Blankets & Pillows', 'Free WiFi', 'Emergency Exit Door', 'Live GPS Tracking', 'Water Bottle'],
        boardingPoints: ['Majestic (09:30 PM)', 'Shantinagar (10:00 PM)', 'Electronic City Toll (10:45 PM)'],
        droppingPoints: ['Shamshabad Airport (05:45 AM)', 'Gachibowli ORR (06:15 AM)', 'Ameerpet (06:45 AM)'],
      },
    },
    create: {
      id: '00000000-0000-0000-0000-000000000003',
      name: 'Royal Express: Bangalore ➔ Hyderabad (AC Multi-Axle Sleeper)',
      venue: 'Majestic Terminal 4, Bangalore ➔ Gachibowli, Hyderabad',
      category: 'BUS',
      meta: {
        eventType: 'BUS',
        operator: 'Royal Express Travels',
        busType: 'Volvo B11R 9600 Multi-Axle AC Sleeper (2+1)',
        origin: 'Bangalore (Majestic / Electronic City)',
        destination: 'Hyderabad (Gachibowli / Ameerpet)',
        departureTime: '09:30 PM (Tomorrow)',
        arrivalTime: '06:30 AM (Next Day)',
        duration: '9h 00m Overnight',
        amenities: ['Personal Charging Ports', 'Warm Blankets & Pillows', 'Free WiFi', 'Emergency Exit Door', 'Live GPS Tracking', 'Water Bottle'],
        boardingPoints: ['Majestic (09:30 PM)', 'Shantinagar (10:00 PM)', 'Electronic City Toll (10:45 PM)'],
        droppingPoints: ['Shamshabad Airport (05:45 AM)', 'Gachibowli ORR (06:15 AM)', 'Ameerpet (06:45 AM)'],
      },
      eventDate: tomorrow,
      totalSeats: 36,
      status: 'ACTIVE',
    },
  });
  console.log('✅ Bus event 1 verified:', busEvent1.name);

  // Seed 36 Bus Berths:
  // Lower Deck: 6 rows (L1 to L6) * 3 berths = 18 berths
  // Upper Deck: 6 rows (U1 to U6) * 3 berths = 18 berths
  // Berth 1 = Left Window (Double Berth A)
  // Berth 2 = Left Aisle (Double Berth B)
  // Berth 3 = Right Window (Single Sleeper Berth)
  const bus1SeatsCount = await prisma.seat.count({ where: { eventId: busEvent1.id } });
  if (bus1SeatsCount < 36) {
    const busSeats = [];
    // Lower Deck
    for (let r = 1; r <= 6; r++) {
      const row = `L${r}`;
      busSeats.push({ eventId: busEvent1.id, section: SectionType.GENERAL, rowNumber: row, seatNumber: 1, basePrice: 1450 }); // Left Window
      busSeats.push({ eventId: busEvent1.id, section: SectionType.GENERAL, rowNumber: row, seatNumber: 2, basePrice: 1350 }); // Left Aisle
      busSeats.push({ eventId: busEvent1.id, section: SectionType.PREMIUM, rowNumber: row, seatNumber: 3, basePrice: 1800 }); // Right Single Berth
    }
    // Upper Deck
    for (let r = 1; r <= 6; r++) {
      const row = `U${r}`;
      busSeats.push({ eventId: busEvent1.id, section: SectionType.GENERAL, rowNumber: row, seatNumber: 1, basePrice: 1550 }); // Upper Left Window
      busSeats.push({ eventId: busEvent1.id, section: SectionType.GENERAL, rowNumber: row, seatNumber: 2, basePrice: 1450 }); // Upper Left Aisle
      busSeats.push({ eventId: busEvent1.id, section: SectionType.VIP, rowNumber: row, seatNumber: 3, basePrice: 1950 });     // Upper Right Single Luxury
    }
    await prisma.seat.createMany({ data: busSeats, skipDuplicates: true });
    console.log(`✅ Seeded ${busSeats.length} luxury bus sleeper berths for Bangalore ➔ Hyderabad!`);
  }

  // =========================================================================
  // EVENT 4: BUS TRAVEL (Mumbai ➔ Goa Coastal Cruiser AC Sleeper)
  // =========================================================================
  const busEvent2 = await prisma.event.upsert({
    where: { id: '00000000-0000-0000-0000-000000000004' },
    update: {
      category: 'BUS',
      meta: {
        eventType: 'BUS',
        operator: 'IntrCity Coastal SmartBus',
        busType: 'Scania Multi-Axle Premium AC Sleeper',
        origin: 'Mumbai (Borivali / Sion / Vashi)',
        destination: 'Goa (Panjim / Mapusa)',
        departureTime: '08:00 PM (This Friday)',
        arrivalTime: '08:30 AM (Saturday)',
        duration: '12h 30m Coastal Highway',
        amenities: ['Curtained Berths', 'USB Fast Chargers', 'Reading Lamp', 'Snack Box & Water', 'Clean Linens'],
        boardingPoints: ['Borivali West (08:00 PM)', 'Sion Circle (09:00 PM)', 'Vashi Old Toll (09:45 PM)'],
        droppingPoints: ['Mapusa Bus Stand (07:45 AM)', 'Panjim KTC Bus Stand (08:30 AM)'],
      },
    },
    create: {
      id: '00000000-0000-0000-0000-000000000004',
      name: 'Coastal Cruiser: Mumbai ➔ Goa (Scenic Overnight Sleeper)',
      venue: 'Borivali Station, Mumbai ➔ Panjim Central, Goa',
      category: 'BUS',
      meta: {
        eventType: 'BUS',
        operator: 'IntrCity Coastal SmartBus',
        busType: 'Scania Multi-Axle Premium AC Sleeper',
        origin: 'Mumbai (Borivali / Sion / Vashi)',
        destination: 'Goa (Panjim / Mapusa)',
        departureTime: '08:00 PM (This Friday)',
        arrivalTime: '08:30 AM (Saturday)',
        duration: '12h 30m Coastal Highway',
        amenities: ['Curtained Berths', 'USB Fast Chargers', 'Reading Lamp', 'Snack Box & Water', 'Clean Linens'],
        boardingPoints: ['Borivali West (08:00 PM)', 'Sion Circle (09:00 PM)', 'Vashi Old Toll (09:45 PM)'],
        droppingPoints: ['Mapusa Bus Stand (07:45 AM)', 'Panjim KTC Bus Stand (08:30 AM)'],
      },
      eventDate: thisWeekend,
      totalSeats: 30,
      status: 'ACTIVE',
    },
  });
  console.log('✅ Bus event 2 verified:', busEvent2.name);

  const bus2SeatsCount = await prisma.seat.count({ where: { eventId: busEvent2.id } });
  if (bus2SeatsCount < 30) {
    const busSeats = [];
    // Lower Deck 5 rows * 3 = 15
    for (let r = 1; r <= 5; r++) {
      const row = `L${r}`;
      busSeats.push({ eventId: busEvent2.id, section: SectionType.GENERAL, rowNumber: row, seatNumber: 1, basePrice: 1600 });
      busSeats.push({ eventId: busEvent2.id, section: SectionType.GENERAL, rowNumber: row, seatNumber: 2, basePrice: 1500 });
      busSeats.push({ eventId: busEvent2.id, section: SectionType.PREMIUM, rowNumber: row, seatNumber: 3, basePrice: 2100 });
    }
    // Upper Deck 5 rows * 3 = 15
    for (let r = 1; r <= 5; r++) {
      const row = `U${r}`;
      busSeats.push({ eventId: busEvent2.id, section: SectionType.GENERAL, rowNumber: row, seatNumber: 1, basePrice: 1700 });
      busSeats.push({ eventId: busEvent2.id, section: SectionType.GENERAL, rowNumber: row, seatNumber: 2, basePrice: 1600 });
      busSeats.push({ eventId: busEvent2.id, section: SectionType.VIP, rowNumber: row, seatNumber: 3, basePrice: 2250 });
    }
    await prisma.seat.createMany({ data: busSeats, skipDuplicates: true });
    console.log(`✅ Seeded ${busSeats.length} luxury berths for Mumbai ➔ Goa!`);
  }

  console.log('🎉 Database seeding completed successfully for all Concerts, Theatres & Bus Travels!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
