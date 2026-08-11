const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

async function main() {
    const prisma = new PrismaClient();
    const user = await prisma.user.findFirst();
    if (user) {
        const hashedPassword = await bcrypt.hash('password123', 10);
        await prisma.user.update({
            where: { id: user.id },
            data: { password: hashedPassword }
        });
        console.log(`Email: ${user.email}`);
        console.log(`Password: password123`);
    } else {
        console.log("No user found in the database. You can register via the frontend.");
    }
    process.exit(0);
}

main().catch(console.error);
