import { PrismaClient, ResourceType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Phase 2 Campus Infrastructure & Sample Resources...');

  // 1. Buildings
  const adminBuilding = await prisma.building.upsert({
    where: { code: 'ADMIN' },
    update: {},
    create: {
      name: 'Admin Building',
      code: 'ADMIN',
      description: 'Houses Common First Year classrooms and MCA Laboratories',
    },
  });

  const elecBuilding = await prisma.building.upsert({
    where: { code: 'ELEC' },
    update: {},
    create: {
      name: 'Electrical Building',
      code: 'ELEC',
      description: 'Houses Electrical, ENTC, CSE-AIML, CSE-Cybersecurity & MCA',
    },
  });

  const mechBuilding = await prisma.building.upsert({
    where: { code: 'MECH' },
    update: {},
    create: {
      name: 'Mechanical Building',
      code: 'MECH',
      description: 'Houses IT, Chemical, Mechanical departments & workshops',
    },
  });

  console.log('Buildings created: Admin, Electrical, Mechanical');

  // 2. Zones
  const feZone = await prisma.zone.upsert({
    where: { buildingId_name: { buildingId: adminBuilding.id, name: 'First Year Zone' } },
    update: {},
    create: { name: 'First Year Zone', code: 'ADMIN-FE', buildingId: adminBuilding.id },
  });

  const elecZone = await prisma.zone.upsert({
    where: { buildingId_name: { buildingId: elecBuilding.id, name: 'Electrical Zone' } },
    update: {},
    create: { name: 'Electrical Zone', code: 'ELEC-EE', buildingId: elecBuilding.id },
  });

  const aimlZone = await prisma.zone.upsert({
    where: { buildingId_name: { buildingId: elecBuilding.id, name: 'CSE-AIML Zone' } },
    update: {},
    create: { name: 'CSE-AIML Zone', code: 'ELEC-AIML', buildingId: elecBuilding.id },
  });

  const cyberZone = await prisma.zone.upsert({
    where: { buildingId_name: { buildingId: elecBuilding.id, name: 'CSE-Cybersecurity Zone' } },
    update: {},
    create: { name: 'CSE-Cybersecurity Zone', code: 'ELEC-CYBER', buildingId: elecBuilding.id },
  });

  const itZone = await prisma.zone.upsert({
    where: { buildingId_name: { buildingId: mechBuilding.id, name: 'IT Zone' } },
    update: {},
    create: { name: 'IT Zone', code: 'MECH-IT', buildingId: mechBuilding.id },
  });

  const mechZone = await prisma.zone.upsert({
    where: { buildingId_name: { buildingId: mechBuilding.id, name: 'Mechanical Zone' } },
    update: {},
    create: { name: 'Mechanical Zone', code: 'MECH-ME', buildingId: mechBuilding.id },
  });

  const workshopZone = await prisma.zone.upsert({
    where: { buildingId_name: { buildingId: mechBuilding.id, name: 'Central Workshops' } },
    update: {},
    create: { name: 'Central Workshops', code: 'MECH-WS', buildingId: mechBuilding.id },
  });

  console.log('Zones created across buildings.');

  // 3. Sample Rooms
  const sampleRooms = [
    {
      name: 'FE Lecture Hall 1',
      building: 'Admin Building',
      buildingId: adminBuilding.id,
      zoneId: feZone.id,
      capacity: 75,
      type: ResourceType.CLASSROOM,
      capabilities: ['Projector', 'Smart Board'],
    },
    {
      name: 'AIML Lab 1',
      building: 'Electrical Building',
      buildingId: elecBuilding.id,
      zoneId: aimlZone.id,
      capacity: 35,
      type: ResourceType.LAB,
      isLabRoom: true,
      capabilities: ['Computers', 'Python/AI Tools', 'GPU Workstations'],
    },
    {
      name: 'Cybersecurity Lab',
      building: 'Electrical Building',
      buildingId: elecBuilding.id,
      zoneId: cyberZone.id,
      capacity: 30,
      type: ResourceType.LAB,
      isLabRoom: true,
      capabilities: ['Computers', 'Cybersecurity Testbed', 'Networking Equipment'],
    },
    {
      name: 'IT Classroom A',
      building: 'Mechanical Building',
      buildingId: mechBuilding.id,
      zoneId: itZone.id,
      capacity: 65,
      type: ResourceType.CLASSROOM,
      capabilities: ['Projector'],
    },
    {
      name: 'Central Mechanical Workshop 1',
      building: 'Mechanical Building',
      buildingId: mechBuilding.id,
      zoneId: workshopZone.id,
      capacity: 40,
      type: ResourceType.WORKSHOP,
      isLabRoom: true,
      capabilities: ['Mechanical Workshop Tools', 'Lathe Machines', 'Safety Equipment'],
    },
  ];

  for (const r of sampleRooms) {
    const existing = await prisma.classroom.findFirst({
      where: { name: r.name, buildingId: r.buildingId },
    });
    if (!existing) {
      await prisma.classroom.create({ data: r });
    }
  }

  console.log('Sample classrooms, labs & workshops seeded successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
