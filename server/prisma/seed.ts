import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const slots = [
    { startTime: '09:00', endTime: '10:00' },
    { startTime: '10:00', endTime: '11:00' },
    { startTime: '11:00', endTime: '11:15' },
    { startTime: '11:30', endTime: '12:30' },
    { startTime: '12:30', endTime: '13:30' },
    { startTime: '14:15', endTime: '15:15' },
    { startTime: '15:15', endTime: '16:15' },
    { startTime: '16:15', endTime: '17:15' },
];

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

async function main() {
    console.log('Clearing existing TimeSlots...');
    // Since timeSlot is referenced in Timetable, we should clear Timetable first or cascade
    await prisma.timetable.deleteMany();
    await prisma.timeSlot.deleteMany();

    console.log('Inserting new TimeSlots...');
    for (const day of days) {
        for (const slot of slots) {
            await prisma.timeSlot.create({
                data: {
                    day,
                    startTime: slot.startTime,
                    endTime: slot.endTime,
                },
            });
        }
    }

    console.log('Seeding complete. New TimeSlots created.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
